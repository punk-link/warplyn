import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { constants, createReadStream } from "node:fs";
import { access, mkdir, open, realpath, rm, type FileHandle } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { prepareAppImageReplacement } from "../../../infrastructure/recovery/restoration/appimage-replacement.js";
import { readAppImageUpdateMetadata } from "../validation/appimage-update-metadata.js";

const releaseRoot = "https://github.com/punk-link/warplyn/releases/download/";


async function hasVerifiedImage(path: string, expected: { size: number; sha256: string }): Promise<boolean> {
    try {
        const hash = createHash("sha256");
        let size = 0;

        for await (const chunk of createReadStream(path)) {
            size += chunk.length;
            if (size > expected.size)
                return false;

            hash.update(chunk);
        }

        return size === expected.size && hash.digest("hex") === expected.sha256;
    } catch {
        return false;
    }
}


export async function getInstalledAppImage(packaged: boolean): Promise<string | undefined> {
    const path = process.env.APPIMAGE;
    const mount = process.env.APPDIR;
    if (!packaged || process.platform !== "linux" || process.arch !== "x64" || !path || !mount || !isAbsolute(path))
        return undefined;

    const executable = await realpath(process.execPath);
    if (!executable.startsWith(`${await realpath(mount)}/`))
        return undefined;

    await access(path, constants.R_OK | constants.X_OK);

    return realpath(path);
}


async function fetchReleaseAsset(url: string, fetchAsset: typeof fetch): Promise<Response> {
    const response = await fetchAsset(url);
    if (!response.ok)
        throw new Error("Update download failed.");

    return response;
}


async function downloadImage(response: Response, path: string, expected: { size: number; sha256: string }): Promise<void> {
    if (!response.body)
        throw new Error("Missing update content.");

    const file = await open(path, "wx", 0o600);
    const reader = response.body.getReader();
    try {
        await writeVerifiedImageContent(reader, file, expected);
        await file.sync();
    } finally {
        try {
            await reader.cancel();
        } finally {
            await file.close();
        }
    }
}


async function writeVerifiedImageContent(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    file: FileHandle,
    expected: { size: number; sha256: string },
): Promise<void> {
    const hash = createHash("sha256");
    let size = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;

        size += value.byteLength;
        if (size > expected.size)
            throw new Error("Oversized update.");

        hash.update(value);
        await file.writeFile(value);
    }

    if (size !== expected.size || hash.digest("hex") !== expected.sha256)
        throw new Error("Update integrity check failed.");
}


export function createAppImageUpdater(installed: string, cache: string, fetchAsset: typeof fetch, restart: () => void | Promise<void>) {
    const events = new EventEmitter();
    let feed = "";
    let downloaded: string | undefined;
    let replacement: Awaited<ReturnType<typeof prepareAppImageReplacement>> | undefined;
    let controller = new AbortController();
    let busy = false;


    async function readMetadata(response: Response): Promise<unknown> {
        if (!response.body)
            throw new Error("Missing update metadata.");

        const reader = response.body.getReader();
        let text = "";
        const decoder = new TextDecoder();
        let size = 0;
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;

                size += value.byteLength;
                if (size > 4096)
                    throw new Error("Oversized update metadata.");

                text += decoder.decode(value, { stream: true });
            }

            return JSON.parse(text + decoder.decode());
        } finally {
            await reader.cancel();
        }
    }


    async function getMetadata(url: string, fetchUpdate: typeof fetch) {
        const versionPrefix = /^v/;
        const version = url.slice(releaseRoot.length).replace(versionPrefix, "");
        const response = await fetchReleaseAsset(`${url}/warplyn-appimage-x64.json`, fetchUpdate);

        return readAppImageUpdateMetadata(await readMetadata(response), version);
    }


    async function download(): Promise<void> {
        const signal = controller.signal;
        const fetchUpdate: typeof fetch = (url, options) => fetchAsset(url, { ...options, signal });
        const metadata = await getMetadata(feed, fetchUpdate);

        await mkdir(cache, { recursive: true, mode: 0o700 });

        const path = join(cache, metadata.file);
        if (await hasVerifiedImage(path, metadata)) {
            downloaded = path;
            events.emit("update-downloaded");

            return;
        }

        await rm(path, { force: true });

        try {
            await downloadImage(await fetchReleaseAsset(`${feed}/${metadata.file}`, fetchUpdate), path, metadata);
            downloaded = path;
            events.emit("update-downloaded");
        } catch (error) {
            await rm(path, { force: true });
            throw error;
        }
    }


    return {
        async restoreDownloaded(url: string): Promise<boolean> {
            const metadata = await getMetadata(url, fetchAsset);
            const path = join(cache, metadata.file);
            if (!await hasVerifiedImage(path, metadata))
                return false;

            downloaded = path;

            return true;
        },
        on: (event: "update-downloaded" | "error", listener: () => void) => {
            events.on(event, listener);
        },
        setFeedURL({ url }: { url: string }) {
            const numberPattern = /^v\d+\.\d+\.\d+(?:-preview\.\d+(?:\.security)?)?$/;
            if (!url.startsWith(releaseRoot) || !numberPattern.test(url.slice(releaseRoot.length)))
                throw new Error("Invalid release feed.");

            feed = url;
        },
        checkForUpdates() {
            if (busy) {
                events.emit("error");
                return;
            }

            busy = true;
            downloaded = undefined;
            controller = new AbortController();
            void download().catch(() => events.emit("error")).finally(
                () => {
                    busy = false;
                }
            );
        },
        cancelDownload() {
            controller.abort();
        },
        async prepareApply() {
            if (!downloaded)
                throw new Error("No staged update.");

            await replacement?.cancel();
            replacement = await prepareAppImageReplacement(installed, downloaded);
        },
        async quitAndInstall() {
            if (!replacement)
                throw new Error("No prepared update.");

            try {
                await replacement.apply();
            } finally {
                await restart();
            }
        },
    };
}

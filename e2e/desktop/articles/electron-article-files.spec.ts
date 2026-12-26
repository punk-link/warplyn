import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { _electron, expect, test, type ElectronApplication, type Page } from "@playwright/test";
import { evaluateIdempotent } from "../../test-support/desktop/electron-evaluation.js";


async function launchArticleFiles(root: string): Promise<ElectronApplication> {
    const env = { ...process.env, WARPLYN_DATA_DIR: join(root, "data"), WARPLYN_AI_API_KEY: "" };
    delete env.ELECTRON_RUN_AS_NODE;
    const app = await _electron.launch(
        {
            args: [resolve("packages/electron"), `--user-data-dir=${join(root, "profile")}`],
            env,
        }
    );
    const page = await app.firstWindow();
    await page.waitForURL("http://127.0.0.1:5173/");
    await page.evaluate(() => localStorage.setItem("skladno.update-permission.v1", "complete"));
    await page.evaluate(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
    await page.reload();

    return app;
}


async function chooseNativePaths(app: ElectronApplication, source: string | null, target: string | null): Promise<void> {
    const configure = () => app.evaluateHandle(
        ({ dialog }, paths) => {
            dialog.showOpenDialog = async () => ({ canceled: paths.source === null, filePaths: paths.source ? [paths.source] : [] });
            dialog.showSaveDialog = async () => ({ canceled: paths.target === null, filePath: paths.target ?? undefined });
        },
        { source, target }
    );
    const configured = await evaluateIdempotent(configure);
    await configured.dispose();
}


async function dismissNotifications(page: Page): Promise<void> {
    const dismissNotificationPattern = /^Dismiss notification:/;
    const notifications = page.getByRole("button", { name: dismissNotificationPattern });
    while (await notifications.count())
        await notifications.evaluateAll(
            (buttons) => buttons.forEach(
                (button) => {
                    if (button instanceof HTMLButtonElement)
                        button.click();
                }
            )
        );
}


function articleActions(page: Page) {
    return page.locator("[data-focus-area=article-header]").getByRole("button", { name: "More Article actions" });
}


async function saveArticleToFile(page: Page): Promise<void> {
    await dismissNotifications(page);
    await articleActions(page).click();
    await page.getByRole("menuitem", { name: "Save to file…", exact: true }).click();
}


async function loadArticleFromFile(page: Page): Promise<void> {
    await dismissNotifications(page);
    await articleActions(page).click();
    await page.getByRole("menuitem", { name: "Load from file…", exact: true }).click();
}


test(
    "native Markdown dialogs round trip whole Articles and Revisions through the production bridge",
    async () => {
        test.setTimeout(180_000);
        const root = await mkdtemp(join(tmpdir(), "warplyn-native-article-files-"));
        const source = join(root, "source.md");
        const target = join(root, "target.md");
        const content = "# Native café 🙂\n\n[docs](https://example.com)\n\n```ts\nconst value = 34;\n```";
        await writeFile(source, content);
        let app: ElectronApplication | undefined;
        try {
            console.time("native files: launch");
            app = await launchArticleFiles(root);
            console.timeEnd("native files: launch");
            console.time("native files: Markdown and Revision export");
            let page = await app.firstWindow();
            await chooseNativePaths(app, source, target);
            await page.getByRole("button", { name: "Create" }).click();
            const editor = page.getByRole("textbox", { name: "Article draft" });
            await editor.fill("Original whole Draft");
            await editor.press("ControlOrMeta+a");
            await saveArticleToFile(page);
            await expect(page.getByText("Article saved to file")).toBeVisible();
            expect(await readFile(target, "utf8")).toBe("Original whole Draft");
            await dismissNotifications(page);
            await page.locator("[data-workspace-panel=article-library] [aria-current=page]").click({ button: "right" });
            await page.getByRole("menuitem", { name: "Load from file…" }).click();
            await expect(page.getByRole("button", { name: "Rename article: Native café 🙂" })).toBeVisible();
            await editor.fill("New Draft");
            await expect(editor).toContainText("New Draft");
            await dismissNotifications(page);
            await page.locator("[data-workspace-panel=article-library] [aria-current=page]").click({ button: "right" });
            await page.getByRole("menuitem", { name: "Save to file…" }).click();
            await expect(articleActions(page)).toBeVisible();
            await expect.poll(() => readFile(target, "utf8").catch(() => "")).toBe("# New Draft");
            await page.getByRole("tab", { name: "Revisions" }).click();
            const saveRevision = page.getByRole("region", { name: "Saved Article content" }).getByRole("button", { name: "Save to file", exact: true });
            await saveRevision.click();
            await expect(saveRevision).toBeEnabled();
            expect(await readFile(target, "utf8")).toBe(content);
            await page.getByRole("tab", { name: "Write", exact: true }).click();
            await expect(editor).toContainText("New Draft");
            console.timeEnd("native files: Markdown and Revision export");
            for (const format of ["html", "docx", "rtf"]) {
                console.time(`native files: ${format} round trip`);
                const formatPath = join(root, `roundtrip.${format}`);
                await chooseNativePaths(app, source, formatPath);
                await loadArticleFromFile(page);
                await expect(articleActions(page)).toBeVisible();
                await expect(editor).toContainText("const value = 34;");
                await saveArticleToFile(page);
                await expect.poll(async () => (await readFile(formatPath).catch(() => Buffer.alloc(0))).length).toBeGreaterThan(0);
                await expect(page.getByRole("dialog", { name: "Save to file…" })).not.toBeVisible();
                await chooseNativePaths(app, formatPath, target);
                await loadArticleFromFile(page);
                const review = page.getByRole("dialog", { name: "Review imported Article" });
                await expect(review).toBeVisible({ timeout: 20_000 });
                await review.getByRole("button", { name: "Import", exact: true }).click();
                await expect(review).not.toBeVisible();
                await expect(articleActions(page)).toBeVisible();
                await expect(editor).toContainText("const value = 34;");
                console.timeEnd(`native files: ${format} round trip`);
            }

            console.time("native files: cancellation and unreadable input");
            await editor.click();
            await page.keyboard.press("Control+A");
            await page.keyboard.type("New Draft");
            await expect(editor).toContainText("New Draft");
            await expect(page.getByRole("status", { name: "Draft saved" })).toBeVisible({ timeout: 10_000 });
            await chooseNativePaths(app, null, null);
            await loadArticleFromFile(page);
            await expect(editor).toContainText("New Draft");
            await expect(articleActions(page)).toBeFocused();
            await dismissNotifications(page);

            await chooseNativePaths(app, join(root, "missing.md"), target);
            await loadArticleFromFile(page);
            const chooseReadableMarkdownPattern = /Choose a readable Markdown, HTML, DOCX, or RTF file/;
            await expect(page.getByText(chooseReadableMarkdownPattern)).toBeVisible();
            await expect(editor).toContainText("New Draft");
            console.timeEnd("native files: cancellation and unreadable input");
            console.time("native files: restart and recovery");
            await app.close();
            app = await launchArticleFiles(root);
            page = await app.firstWindow();
            await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("New Draft");
            await page.getByRole("tab", { name: "Revisions" }).click();
            await expect(page.getByRole("navigation", { name: "Revision history" }).getByRole("button")).toHaveCount(1);
            await expect(page.getByText("const value = 34;", { exact: true })).toBeVisible();
            console.timeEnd("native files: restart and recovery");
        } finally {
            console.time("native files: cleanup");
            await app?.close();
            await rm(root, { recursive: true, force: true, maxRetries: 5 });
            console.timeEnd("native files: cleanup");
        }
    }
);


test(
    "built file renderer imports DOCX and RTF in isolated workers",
    async () => {
        test.setTimeout(90_000);
        const root = await mkdtemp(join(tmpdir(), "warplyn-built-file-workers-"));
        const source = join(root, "source.md");
        await writeFile(source, "# Built renderer\n\n**Bold** paragraph.\n\n- One\n    - Nested");
        let app: ElectronApplication | undefined;
        try {
            app = await launchArticleFiles(root);
            const page = await app.firstWindow();
            await app.evaluate(async ({ BrowserWindow }, path) => BrowserWindow.getAllWindows()[0].loadFile(path), resolve("packages/web/dist/index.html"));
            const filePattern = /^file:/;
            await page.waitForURL(filePattern);
            await page.evaluate(() => localStorage.setItem("skladno.update-permission.v1", "complete"));
            await page.evaluate(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
            await page.reload();
            await page.getByRole("button", { name: "Create" }).click();
            await chooseNativePaths(app, source, null);
            await loadArticleFromFile(page);
            const editor = page.getByRole("textbox", { name: "Article draft" });
            await expect(editor).toContainText("Built renderer");
            for (const format of ["docx", "rtf"]) {
                const path = join(root, `built.${format}`);
                await chooseNativePaths(app, null, path);
                await saveArticleToFile(page);
                await expect.poll(async () => (await readFile(path).catch(() => Buffer.alloc(0))).length).toBeGreaterThan(0);
                await chooseNativePaths(app, path, null);
                await loadArticleFromFile(page);
                const review = page.getByRole("dialog", { name: "Review imported Article" });
                await expect(review).toBeVisible({ timeout: 20_000 });
                await expect(review.locator("ul ul")).toHaveCount(1);
                await review.getByRole("button", { name: "Import", exact: true }).click();
                await expect(articleActions(page)).toBeVisible();
                await expect(editor).toContainText("Bold paragraph.");
            }
        } finally {
            await app?.close();
            await rm(root, { recursive: true, force: true, maxRetries: 5 });
        }
    }
);

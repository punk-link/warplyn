import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";


export function createReleasePayload(release, tag) {
    const releaseNotes = release.body || "No release notes provided.";
    const description = releaseNotes.length > 3900 ? `${releaseNotes.slice(0, 3897)}...` : releaseNotes;
    return {
        username: "Warplyn Releases",
        avatar_url: "https://github.com/punk-link.png",
        allowed_mentions: { parse: [] },
        embeds: [
            {
                title: `Warplyn release ${tag}`,
                url: release.url,
                description: `**Changes**\n${description}`,
                fields: [{ name: "Download", value: `[View release assets](${release.url})` }],
            }
        ],
    };
}


export async function notifyRelease(tag, webhookUrl, run = execFileSync, send = fetch) {
    const release = JSON.parse(run("gh", ["release", "view", tag, "--json", "body,url"], { encoding: "utf8" }));
    const response = await send(
        webhookUrl,
        {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "user-agent": "DiscordBot (https://github.com/punk-link/warplyn, 1.0)",
            },
            body: JSON.stringify(createReleasePayload(release, tag)),
        }
    );
    if (!response.ok)
        throw new Error(`Discord release notification failed with HTTP ${response.status}.`);
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    await notifyRelease(process.argv[2], process.env.DISCORD_WEBHOOK_URL);

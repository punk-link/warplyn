import { expect, test, type Locator } from "@playwright/test";
import { applicationSettingsPath } from "@skladno/shared";
import { openReadyArticle } from "../../test-support/browser/ready-article-fixture.js";


test.beforeEach(
    async ({ page }) => {
        const httpRequests = /^https?:/;
        await page.context().route(
            httpRequests,
            (route) => {
                const host = new URL(route.request().url()).hostname;
                return ["127.0.0.1", "localhost", "[::1]"].includes(host) ? route.continue() : route.abort("internetdisconnected");
            }
        );
        await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
    }
);


test(
    "Assistant request time limit persists through Settings reload",
    async ({ page }) => {
        await page.goto("/");
        await page.getByRole("button", { name: "Settings" }).click();
        await page.getByRole("button", { name: "AI assistant" }).click();
        const limit = page.getByRole("combobox", { name: "Request time limit" });
        const progress = page.getByRole("switch", { name: "Show execution progress" });
        await expect(progress).toHaveAttribute("aria-checked", "true");
        const progressSaved = page.waitForResponse((response) => response.url().endsWith("/api/settings/general") && response.request().method() === "PUT");
        await progress.click();
        await progressSaved;
        const saved = page.waitForResponse((response) => response.url().endsWith("/api/settings/general") && response.request().method() === "PUT");
        await limit.selectOption("5");
        await saved;
        await page.reload();
        await page.getByRole("button", { name: "Settings" }).click();
        await page.getByRole("button", { name: "AI assistant" }).click();
        await expect(limit).toHaveValue("5");
        await expect(progress).toHaveAttribute("aria-checked", "false");
        const progressReset = page.waitForResponse((response) => response.url().endsWith("/api/settings/general") && response.request().method() === "PUT");
        await progress.click();
        await progressReset;
        const reset = page.waitForResponse((response) => response.url().endsWith("/api/settings/general") && response.request().method() === "PUT");
        await limit.selectOption("2");
        await reset;
        await expect(limit).toHaveValue("2");
    }
);


async function activateWithKeyboard(page: import("@playwright/test").Page, target: Locator): Promise<void> {
    await target.press("Enter");
}


test(
    "editor context menu prepares a selection Skill without sending or editing",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        const editor = page.getByRole("textbox", { name: "Article draft" });
        await editor.click();
        await editor.press("ControlOrMeta+A");
        await editor.press("Shift+F10");
        await activateWithKeyboard(page, page.getByRole("menuitem", { name: "Article formatting", exact: true }));
        await page.getByRole("menu").getByRole("button", { name: "Bold", exact: true }).click();
        await expect(editor.locator("strong")).toHaveText("Original fixture Article.");
        await editor.press("ControlOrMeta+z");
        await expect(editor.locator("strong")).toHaveCount(0);
        await editor.press("ControlOrMeta+A");
        const writes: string[] = [];
        page.on(
            "request",
            (request) => {
                if (["POST", "PUT", "DELETE"].includes(request.method()))
                    writes.push(request.url());
            }
        );
        await editor.press("Shift+F10");
        await activateWithKeyboard(page, page.getByRole("menuitem", { name: "Skills", exact: true }));
        await activateWithKeyboard(page, page.getByRole("menuitem", { name: "Improve flow and clarity", exact: true }));
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await expect(composer).toContainText("Improve flow and clarity");
        await expect(composer).toBeFocused();
        await expect(editor).toHaveText("Original fixture Article.");
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
        expect(writes).toEqual([]);
    }
);


async function createArticle(page: import("@playwright/test").Page, content = "Original fixture Article."): Promise<void> {
    const create = page.getByRole("button", { name: "Create" });
    const created = page.waitForResponse((response) => response.url().endsWith("/api/articles") && response.request().method() === "POST");
    if (await create.isVisible())
        await create.click();
    else
        await page.getByRole("button", { name: "New article" }).click();

    await created;

    const editor = page.getByRole("textbox", { name: "Article draft" });
    const checkpointed = page.waitForResponse((response) => response.url().includes("/draft") && response.request().method() === "PUT");
    await editor.pressSequentially(content);
    await expect(editor).toContainText(content);
    await checkpointed;
    const saved = page.waitForResponse((response) => response.url().includes("/revisions") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Save revision" }).click();
    await saved;
    await expect(page.getByRole("status", { name: "Saved", exact: true })).toBeVisible();
    const titleNotice = page.getByRole("button", { name: "Dismiss notification: Could not generate an Article title" });
    await titleNotice.click();
    await expect(titleNotice).toBeHidden();
}


test(
    "an earlier suggestion preserves Author edits without interrupting current writing",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page, "It is important to note that retries need limits.");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Shorten text" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await page.getByRole("button", { name: "Resume review" }).click();
        await page.getByRole("textbox", { name: "Proposed text for change 1" }).fill("Keep this wording.");
        await page.getByRole("button", { name: "Continue writing" }).click();
        const editor = page.getByRole("textbox", { name: "Article draft" });
        await editor.fill("New Article wording.");
        await editor.press("Control+s");
        await expect(page.getByRole("button", { name: "Resume review" })).toHaveCount(0);
        await page.getByRole("button", { name: "Earlier suggestion", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Earlier suggestion" })).toBeVisible();
        await expect(page.getByText("Your Article has changed since this suggestion was created.")).toBeVisible();
        await expect(page.locator("ins")).toContainText("Keep this wording.");
        await expect(page.getByRole("button", { name: "Apply", exact: true })).toHaveCount(0);
        await expect(page.getByText("Check preserved details", { exact: true })).toHaveCount(0);
        await page.getByRole("button", { name: "Continue writing" }).click();
        await expect(editor).toHaveText("New Article wording.");
    }
);


test(
    "Apply finishes an all-rejected Proposal without changing the Article",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page, "It is important to note that retries need limits.");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Shorten text" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("button", { name: "Resume review" })).toBeVisible();
        await page.getByRole("tab", { name: "Write", exact: true }).focus();
        await page.keyboard.press("Tab");
        await expect(page.getByRole("button", { name: "Resume review" })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("tab", { name: "Write", exact: true })).toHaveAttribute("aria-selected", "true");
        await expect(page.getByRole("tabpanel")).toHaveAttribute("id", "workspace-panel-write");
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all accepted" }).click();
        await expect(page.getByRole("button", { name: "Apply" })).toBeEnabled();
        await page.getByRole("button", { name: "Continue writing" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toBeFocused();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("It is important to note");
        const activity = page.locator("summary").filter({ hasText: "Proposal ready to review" });
        await expect(activity).toBeVisible();
        await expect(activity.locator("..")).not.toHaveAttribute("open");
        await activity.click();
        await expect(activity.locator("..")).toHaveAttribute("open", "");
        await expect(activity.locator("..").getByText("Preparing a Proposal", { exact: false })).toBeVisible();
        await activity.press("Enter");
        await expect(activity.locator("..")).not.toHaveAttribute("open");
        await page.getByRole("button", { name: "Resume review" }).click();
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Reset all decisions" }).click();
        await expect(page.getByText("Pending", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Apply" })).toBeDisabled();
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all rejected" }).click();
        await expect(page.getByText("Rejected", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Apply", exact: true })).toBeEnabled();
        for (const width of [1440, 900, 640]) {
            await page.setViewportSize({ width, height: 900 });
            const title = await page.getByRole("heading", { name: "Proposal Review" }).boundingBox();
            const decisions = await page.getByRole("button", { name: "Set all decisions…" }).boundingBox();
            expect(title).not.toBeNull();
            expect(decisions).not.toBeNull();
            expect(decisions!.y).toBeGreaterThan(title!.y + title!.height);
        }

        await page.getByRole("button", { name: "Apply", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Proposal Review" })).toHaveCount(0);
        await page.getByRole("tab", { name: "Write", exact: true }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("It is important to note");
    }
);


test(
    "Shorten text stays a Proposal until acceptance and survives reload",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page, "It is important to note that retries need limits.");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Shorten text" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("button", { name: "Resume review" })).toBeVisible();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("It is important to note");
        await page.getByRole("button", { name: "Resume review" }).click();
        const proposed = page.getByRole("textbox", { name: "Proposed text for change 1" });
        for (const panel of [page.locator("del").first(), page.locator("ins").first()])
            await expect(panel).toHaveCSS("background-image", "none");

        await expect(proposed).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        await expect(proposed).toHaveCSS("border-top-width", "0px");
        await expect(proposed).toHaveCSS("padding-left", "0px");
        await expect(proposed).toHaveCSS("resize", "none");
        await proposed.click();
        await expect(proposed).toHaveCSS("box-shadow", "none");
        await expect(proposed).toHaveCSS("outline-style", "none");
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(proposed).toBeFocused();
        await expect(proposed).toHaveCSS("box-shadow", "none");
        await expect(proposed).toHaveCSS("outline-style", "none");
        await expect(page.locator("ins > strong").first()).toHaveCSS("text-decoration-line", "none");
        const originalFont = await page.locator("del").first().evaluate((element) => getComputedStyle(element).font);
        await expect(proposed).toHaveCSS("font", originalFont);
        await proposed.fill("A long proposed paragraph that wraps naturally across the available width. ".repeat(20));
        expect(await proposed.evaluate((element) => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
        const plainBounds = await proposed.boundingBox();
        await page.getByRole("button", { name: "Highlight changes", exact: true }).click();
        const highlighted = page.locator("ins [aria-hidden=true]").first();
        await expect(highlighted).toHaveText(await proposed.inputValue());
        await expect(proposed).toHaveCSS("color", "rgba(0, 0, 0, 0)");
        expect(await highlighted.boundingBox()).toEqual(await proposed.boundingBox());
        expect(await proposed.boundingBox()).toEqual(plainBounds);
        await proposed.fill("Retries need clear limits.");
        await page.getByRole("button", { name: "Stacked", exact: true }).click();
        await expect(proposed).toHaveValue("Retries need clear limits.");
        await page.getByRole("tab", { name: "Write", exact: true }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("It is important to note");
        await page.getByRole("button", { name: "Resume review" }).click();
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all accepted" }).click();
        await page.getByRole("button", { name: "Apply", exact: true }).click();
        await page.getByRole("tab", { name: "Write" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText("Retries need clear limits.");
        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText("Retries need clear limits.");
        await page.getByRole("button", { name: "Resume review" }).click();
        await expect(page.getByRole("textbox", { name: "Proposed text for change 1" })).toHaveValue("Retries need clear limits.");
        await expect(page.getByRole("textbox", { name: "Proposed text for change 1" })).toBeDisabled();
        await expect(page.getByRole("button", { name: "Stacked", exact: true })).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByRole("button", { name: "Highlight changes", exact: true })).toHaveAttribute("aria-pressed", "true");
    }
);


test(
    "Check technical terms is opt-in and preserves Article text after review and reload",
    async ({ page }) => {
        await page.goto("/");
        const content = "TCP is a connectionless protocol. const TCP = 42;";
        await createArticle(page, content);
        await expect(page.getByText("Findings prepared")).toHaveCount(0);
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("button", { name: "Show all Skills" }).click();
        await page.getByRole("option", { name: "Check technical terms" }).click();
        await expect(page.getByText("Findings prepared")).toHaveCount(0);
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByText("Findings prepared")).toBeVisible();
        const factCheckPattern = /Fact Check/;
        await page.getByRole("tab", { name: factCheckPattern }).click();
        await expect(page.getByText("The fixture claim is supported.").first()).toBeVisible();
        await page.getByRole("tab", { name: "Write" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText(content);
        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText(content);
    }
);


test(
    "critical local-first author journeys use deterministic provider output",
    async ({ page, baseURL }) => {
        const settingsUrl = `http://127.0.0.1:8787${applicationSettingsPath}`;
        const settings = await page.request.get(settingsUrl);
        expect(settings.ok()).toBe(true);
        const { general } = await settings.json();
        const configured = await page.request.put(
            `${settingsUrl}/general`,
            { data: { ...general, defaultTranslationLanguages: [] } }
        );
        expect(configured.ok()).toBe(true);
        await page.goto("/");
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
        await page.getByRole("button", { name: "Settings" }).click();
        await page.getByRole("button", { name: "Language defaults", exact: true }).click();
        const translationDefaults = page.getByRole("group", { name: "Default translation languages" });
        await translationDefaults.getByRole("combobox", { name: "Language or regional variant", exact: true }).fill("Spanish");
        await translationDefaults.getByRole("button", { name: "Add", exact: true }).click();
        await page.getByRole("button", { name: "Publishing", exact: true }).click();
        const publishingProfileSaved = page.waitForResponse(
            (response) => response.url().endsWith("/api/settings/publish-limit-profile") && response.request().method() === "PUT",
        );
        await page.getByRole("combobox", { name: "Character-limit profile" }).selectOption("linkedin-post");
        await publishingProfileSaved;
        await page.getByRole("button", { name: "Back", exact: true }).click();
        await createArticle(page);
        await expect(page.getByRole("button", { name: "Character count: 25 of 3,000 characters" })).toBeVisible();
        const publishPattern = /publish/i;
        await expect(page.getByRole("button", { name: publishPattern })).toHaveCount(0);

        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("Improve flow");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("button", { name: "Resume review" })).toBeVisible();
        await page.getByRole("button", { name: "Resume review" }).click();
        await expect(page.getByText("Improved fixture note.")).toBeVisible();

        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all accepted" }).click();
        await page.getByRole("button", { name: "Apply", exact: true }).click();
        await page.getByRole("tab", { name: "Write" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("Improved fixture note.");

        await page.getByRole("tab", { name: "Revisions" }).click();
        const initialRevisionName = /^Initial Revision /;
        await page.getByRole("navigation", { name: "Revision history" }).getByRole("button", { name: initialRevisionName }).click();
        await page.getByRole("button", { name: "Restore this revision" }).click();
        await page.getByRole("button", { name: "Restore revision" }).click();
        await expect(page.getByText("Restored Revision").first()).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Revision history" }).getByText("Inactive")).toBeVisible();

        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("fact check");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Check facts" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        const factCheckPattern = /Fact Check/;
        await expect(page.getByRole("tab", { name: factCheckPattern })).toBeVisible();
        await page.getByRole("tab", { name: factCheckPattern }).click();
        await expect(page.getByText("The fixture claim is supported.").first()).toBeVisible();

        await page.getByRole("button", { name: "Style Profile", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Style Profile" })).toBeVisible();

        await page.getByRole("button", { name: "Back", exact: true }).click();
        await page.getByRole("tab", { name: "Write" }).click();
        await page.getByRole("button", { name: "Copy", exact: true }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("Original fixture Article.");
        await page.getByRole("button", { name: "Copy options" }).click();
        await page.getByRole("menuitem", { name: "Copy plain text" }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("Original fixture Article.");

        await page.getByRole("tab", { name: "Translations" }).click();
        await page.getByRole("button", { name: "New translation…" }).click();
        await page.getByRole("dialog").getByRole("button", { name: "Generate Spanish translation" }).click();
        await page.getByRole("button", { name: "Edit", exact: true }).click();
        await expect(page.getByText("Fixture Article — Spanish").first()).toBeVisible();

        await page.getByRole("button", { name: "Settings" }).click();
        await page.getByRole("button", { name: "General" }).click();
        await page.getByRole("combobox").first().selectOption("dark");
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    }
);


test(
    "Draft persistence and a pending Assistant request survive Settings and Style Profile navigation",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("wait");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("button", { name: "Stop request" })).toBeVisible();

        const draft = "Writing continues while the Assistant waits.";
        const checkpointed = page.waitForResponse((response) => response.url().includes("/draft") && response.request().method() === "PUT");
        await page.getByRole("textbox", { name: "Article draft" }).fill(draft);
        await page.getByRole("button", { name: "Settings", exact: true }).click();
        await expect(page.getByRole("heading", { name: "General", exact: true })).toBeVisible();
        await checkpointed;
        await page.getByRole("button", { name: "Back", exact: true }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText(draft);
        await expect(page.getByRole("button", { name: "Stop request" })).toBeVisible();

        await page.getByRole("button", { name: "Style Profile", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Style Profile", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Back", exact: true }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText(draft);
        await page.getByRole("button", { name: "Stop request" }).click();
        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toHaveText(draft);
    }
);


test(
    "a cancelled assistant stream does not change the Article",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);

        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("wait");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await page.getByRole("button", { name: "Stop request" }).click();
        await expect(page.getByText("Original fixture Article.").first()).toBeVisible();
    }
);


test(
    "extracted claims appear during Fact Check and an Author can skip one",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("inspect pending claims");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Check facts" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();

        const claims = page.getByRole("region", { name: "Claims to check" });
        await expect(claims).toBeVisible();
        await expect(page.getByText("Findings prepared")).toHaveCount(0);
        await claims.getByRole("checkbox", { name: "The first fixture claim." }).focus();
        await page.keyboard.press("Space");
        await expect(page.getByText("Findings prepared")).toBeVisible();
        const factCheckPattern = /Fact Check/;
        await page.getByRole("tab", { name: factCheckPattern }).click();
        await expect(page.getByText("The second fixture claim.").first()).toBeVisible();
        await expect(page.getByText("The first fixture claim.")).toHaveCount(0);
    }
);


test(
    "an Author can reselect a claim before Fact Check finishes",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("restore pending claims");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Check facts" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();

        const claim = page.getByRole("region", { name: "Claims to check" }).getByRole("checkbox", { name: "The first fixture claim." });
        await claim.uncheck();
        await expect(claim).toBeEnabled();
        await claim.check();
        await expect(page.getByText("Findings prepared")).toBeVisible();
        const factCheckPattern = /Fact Check/;
        await page.getByRole("tab", { name: factCheckPattern }).click();
        await expect(page.getByText("The first fixture claim.").first()).toBeVisible();
        await expect(page.getByText("The second fixture claim.").first()).toBeVisible();
    }
);


test(
    "a provider failure leaves the Article unchanged and clears after checkpoint restore",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);

        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("provider error");
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("alert")).toBeVisible();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("Original fixture Article.");
        const editAuthorMessagePattern = /Edit from Author message at/;
        await activateWithKeyboard(page, page.getByRole("button", { name: editAuthorMessagePattern }));
        await page.getByRole("dialog", { name: "Edit from this message?" }).getByRole("button", { name: "Restore conversation" }).click();
        await expect(page.getByRole("alert")).toHaveCount(0);
        await expect(page.getByText("Error details")).toHaveCount(0);
        await expect(page.getByRole("combobox", { name: "Editorial guidance" })).toContainText("provider error");
        await expect(page.getByRole("combobox", { name: "Editorial guidance" })).toBeFocused();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("Original fixture Article.");
        await page.reload();
        await expect(page.getByRole("combobox", { name: "Editorial guidance" })).toContainText("provider error");
        await expect(page.getByRole("alert")).toHaveCount(0);
        await expect(page.getByText("Request failed", { exact: true })).toHaveCount(0);
    }
);


test(
    "Article undo, redo, and Ctrl+S preserve the latest text through reload",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);

        const editor = page.getByRole("textbox", { name: "Article draft" });
        await editor.pressSequentially(" Saved with shortcut.");
        await editor.press("Control+Z");
        await expect(editor).not.toContainText("Saved with shortcut.");
        await editor.press("Control+Y");
        await expect(editor).toContainText("Saved with shortcut.");
        const saved = page.waitForResponse((response) => response.url().includes("/revisions") && response.request().method() === "POST");
        await editor.press("Control+S");

        await saved;
        await expect(editor).toContainText("Saved with shortcut.");
        await expect(page.getByRole("status", { name: "Saved", exact: true })).toBeVisible();
        await page.reload();
        await expect(editor).toContainText("Saved with shortcut.");
    }
);


test(
    "saving from Revisions updates the open timeline and survives reload",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        await page.getByRole("textbox", { name: "Article draft" }).pressSequentially(" Saved from Revisions.");
        await page.getByRole("tab", { name: "Revisions" }).click();
        const timeline = page.getByRole("navigation", { name: "Revision history" });
        await expect(timeline.getByRole("button")).toHaveCount(2);

        await page.getByRole("button", { name: "Save revision" }).click();
        await expect(timeline.getByRole("button")).toHaveCount(3);
        await expect(timeline.getByRole("button").first()).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByRole("region", { name: "Saved Article content" })).toContainText("Saved from Revisions.");
        await page.reload();
        await expect(timeline.getByRole("button")).toHaveCount(3);
        await expect(page.getByRole("region", { name: "Saved Article content" })).toContainText("Saved from Revisions.");
    }
);


test(
    "the Assistant Lexical composer supports skill tags and slash invocation",
    async ({ page, baseURL }) => {
        await page.goto("/");
        await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
        await createArticle(page);

        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.click();
        await expect(composer).toBeFocused();
        await composer.fill("Keep this focused /draft");
        await expect(composer).toHaveAttribute("aria-expanded", "true");
        await expect(composer).toHaveAttribute("aria-activedescendant", "assistant-skill-option-narrative_draft");
        await expect(page.getByRole("listbox", { name: "Quick actions" })).toBeVisible();
        await expect(page.getByRole("option", { name: "Turn ideas into a draft" })).toBeVisible();
        await page.getByRole("option", { name: "Turn ideas into a draft" }).click();
        await expect(page.getByLabel("Remove Turn ideas into a draft")).toBeVisible();
        await expect(composer).not.toContainText("/draft");

        await page.getByLabel("Remove Turn ideas into a draft").click();
        await expect(page.getByLabel("Remove Turn ideas into a draft")).toHaveCount(0);

        await composer.fill("word/draft");
        await expect(page.getByRole("listbox", { name: "Quick actions" })).toHaveCount(0);
        await composer.fill("https://example.test/draft");
        await expect(page.getByRole("listbox", { name: "Quick actions" })).toHaveCount(0);
        await composer.fill("`/draft`");
        await expect(page.getByRole("listbox", { name: "Quick actions" })).toHaveCount(0);

        await composer.fill("/f");
        await composer.press("ArrowDown");
        await expect(composer).toHaveAttribute("aria-activedescendant", "assistant-skill-option-fact_checking");
        await composer.press("Tab");
        await expect(page.getByLabel("Remove Check facts")).toBeVisible();
        await page.getByLabel("Remove Check facts").click();

        await composer.fill("/sty");
        await composer.press("Escape");
        await expect(page.getByRole("listbox", { name: "Quick actions" })).toHaveCount(0);
        await expect(composer).toContainText("/sty");

        await composer.fill("before ");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await expect(page.getByLabel("Remove Improve flow and clarity")).toBeVisible();
        await page.getByRole("button", { name: "Collapse Editorial Assistant Panel" }).click();
        await page.getByRole("button", { name: "Expand Editorial Assistant Panel" }).click();
        await expect(page.getByLabel("Remove Improve flow and clarity")).toBeVisible();
        await page.getByLabel("Remove Improve flow and clarity").click();

        await composer.focus();
        await page.evaluate(() => navigator.clipboard.writeText("shortcut paste"));
        await composer.press("Control+V");
        await expect(composer).toContainText("shortcut paste");
        await composer.fill("");

        await composer.evaluate(
            (element) => {
                const clipboardData = new DataTransfer();
                clipboardData.setData("text/plain", "plain\ntext");
                element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData }));
            }
        );
        await expect(composer).toContainText("plain");
        await expect(composer).toContainText("text");
    }
);


test(
    "a completed selection suggestion is approved through Proposal Review",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        const editor = page.getByRole("textbox", { name: "Article draft" });
        await editor.click();
        await editor.press("ControlOrMeta+A");
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("E2E edit and suggest");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("button", { name: "Apply to selection" })).toHaveCount(0);
        await expect(page.getByText("Suggested replacement", { exact: true })).toHaveCount(0);
        await page.getByRole("button", { name: "Review Proposal", exact: true }).click();
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all accepted" }).click();
        await page.getByRole("button", { name: "Apply", exact: true }).click();
        await page.getByRole("tab", { name: "Write", exact: true }).click();
        await expect(editor).toContainText("Improved fixture Article.");
    }
);


test(
    "direct Assistant mode applies an explicitly requested Article edit",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        const mode = page.getByRole("switch", { name: "Apply edits directly" });
        expect((await mode.boundingBox())?.width).toBeLessThan(300);
        await expect(page.getByText("You approve each suggested replacement from its reply.")).toHaveCount(0);
        await mode.focus();
        await expect(mode).not.toBeChecked();
        await page.keyboard.press("Space");
        await expect(mode).toBeChecked();
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("E2E edit and apply");
        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await page.getByRole("button", { name: "Send editorial request" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("Improved fixture Article.");
        await expect(page.getByText("Applied as a new Revision")).toBeVisible();
        await expect(page.getByRole("button", { name: "Replace Article" })).toHaveCount(0);
    }
);


test(
    "an untagged edit request uses the Article and survives reload after Author approval",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page, "ё first. ё second.");
        const editor = page.getByRole("textbox", { name: "Article draft" });
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("Change ё to е");
        await page.getByRole("button", { name: "Send editorial request" }).click();

        await expect(page.getByRole("button", { name: "Review Proposal", exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: "Replace Article" })).toHaveCount(0);
        await expect(editor).toContainText("ё first. ё second.");
        await page.getByRole("button", { name: "Review Proposal", exact: true }).click();
        await page.getByRole("button", { name: "Set all decisions…" }).click();
        await page.getByRole("menuitem", { name: "Mark all accepted" }).click();
        await page.getByRole("button", { name: "Apply", exact: true }).click();
        await page.getByRole("tab", { name: "Write", exact: true }).click();
        await expect(editor).toContainText("е first. е second.");

        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("е first. е second.");
        await expect(page.getByRole("button", { name: "Replace Article" })).toHaveCount(0);
    }
);


test(
    "unsent Assistant text survives reload for its Article and clears when erased",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.fill("Unsent direction");
        await expect(composer).toContainText("Unsent direction");
        await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("skladno-assistant-composer:")).length)).toBe(1);

        await page.reload();
        await expect(composer).toContainText("Unsent direction");
        await composer.press("ControlOrMeta+A");
        await composer.press("Backspace");
        await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("skladno-assistant-composer:")).length)).toBe(0);
        await page.reload();
        await expect(composer).toBeEmpty();
    }
);


test(
    "Assistant skill tags delete as single Lexical tokens",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);

        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await expect(page.getByLabel("Remove Improve flow and clarity")).toBeVisible();
        await expect(page.locator("[data-assistant-composer] [data-lexical-text]")).toHaveText(" ");
        await page.keyboard.press("Backspace");
        await expect(page.getByLabel("Remove Improve flow and clarity")).toBeVisible();
        await page.keyboard.press("Backspace");
        await expect(page.getByLabel("Remove Improve flow and clarity")).toHaveCount(0);
    }
);


test(
    "Assistant skill tags can be removed without clearing guidance",
    async ({ page }) => {
        await page.goto("/");
        await createArticle(page);

        await page.getByRole("button", { name: "Quick actions" }).click();
        await page.getByRole("option", { name: "Improve flow and clarity" }).click();
        await expect(page.getByLabel("Remove Improve flow and clarity")).toBeVisible();
        await expect(page.locator("[data-assistant-composer] [data-lexical-text]")).toHaveText(" ");
        await page.keyboard.type("keep writing");
        await page.getByLabel("Remove Improve flow and clarity").click();
        await expect(page.getByLabel("Remove Improve flow and clarity")).toHaveCount(0);
        await expect(page.locator("[data-assistant-composer]")).toContainText("keep writing");
    }
);


test(
    "an unavailable automatic backup does not prevent editing",
    async ({ page }) => {
        const settingsUrl = `http://127.0.0.1:8787${applicationSettingsPath}`;
        const policy = (await (await page.request.get(settingsUrl)).json()).backupPolicy;
        try {
            await page.goto("/");
            await page.getByRole("button", { name: "Settings" }).click();
            await page.getByRole("button", { name: "Data & backups" }).click();
            await page.getByRole("switch", { name: "Automatic backups" }).click();
            await page.getByRole("button", { name: "Back", exact: true }).click();
            await page.reload();
            await createArticle(page);
        } finally {
            const restored = await page.request.put(`${settingsUrl}/backup-policy`, { data: policy });
            expect(restored.ok()).toBe(true);
        }
    }
);


for (const run of [
    { name: "1440 x 1024 light", viewport: { width: 1440, height: 1024 }, colorScheme: "light" as const },
    { name: "1280 x 800 dark", viewport: { width: 1280, height: 800 }, colorScheme: "dark" as const },
]) {
    test(
        `keyboard release coverage at ${run.name}`,
        async ({ page }) => {
            await page.setViewportSize(run.viewport);
            await page.emulateMedia({ colorScheme: run.colorScheme });
            await openReadyArticle(page, "Keyboard navigation fixture", "Keyboard navigation fixture.");
            await activateWithKeyboard(page, page.getByRole("button", { name: "Settings" }));
            for (const section of ["General", "Key bindings", "AI", "Publishing", "Data & backups"])
                await activateWithKeyboard(page, page.getByRole("button", { name: section }));

            await activateWithKeyboard(page, page.getByRole("button", { name: "Back", exact: true }));

            await page.keyboard.press("Tab");
            const clickableElementPattern = /BUTTON|DIV/;
            await expect(page.evaluate(() => document.activeElement?.tagName))
                .resolves.toMatch(clickableElementPattern);

            await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
                .resolves.toBeTruthy();
        }
    );
}

import { expect, test, type Locator, type Page } from "@playwright/test";


const passage = "The record was useful.";
const source = `The ledger is the shared repair log.\n\n${passage}\n\nWe kept it dry.`;
const invalidMessage = "Selection changed. Reselect a passage or clear the selection before sending.";


async function createArticle(page: Page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
    await page.goto("/");
    await page.getByRole("button", { name: "New article", exact: true }).click();
    const editor = page.getByRole("textbox", { name: "Article draft" });
    await expect(editor).toHaveText("");
    await editor.fill(source);
    await page.getByRole("button", { name: "Save revision", exact: true }).click();

    return editor;
}


async function selectPassage(editor: Locator, text = passage) {
    await editor.focus();
    await editor.press("ArrowRight");
    await editor.evaluate(
        (element, text) => {
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            let node = walker.nextNode();
            while (node && !node.textContent?.includes(text))
                node = walker.nextNode();

            if (!node)
                throw new Error("Selection fixture passage missing");

            const offset = node.textContent!.indexOf(text);
            window.getSelection()?.setBaseAndExtent(node, offset, node, offset + text.length);
            document.dispatchEvent(new Event("selectionchange"));
        },
        text
    );
}


function nextRequest(page: Page) {
    return page.waitForRequest((request) => request.url().endsWith("/assistant/requests") && request.method() === "POST");
}


// Product scenarios: workspace.assistant.selection-deselection, workspace.assistant.selection-inspection
test(
    "full passage inspection supports keyboard, pointer, dismissal and narrow light/dark layouts",
    async ({ page }) => {
        const editor = await createArticle(page);
        const fullPassage = `${source}\n\n${"Long selected passage with the final words still inspectable. ".repeat(35)}`;
        await editor.fill(fullPassage);
        await editor.press("ControlOrMeta+A");
        const trigger = page.getByRole("button", { name: "Inspect selected passage" });
        await expect(trigger).toBeVisible();
        await page.getByRole("combobox", { name: "Editorial guidance" }).focus();
        await page.keyboard.press("Shift+Tab");
        await expect(page.getByRole("button", { name: "Clear Article selection" })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(trigger).toBeFocused();
        await trigger.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Article selection" });
        await expect(dialog.locator("p").first()).toHaveText(fullPassage);
        await expect(dialog.locator("p").first()).toBeFocused();
        await page.keyboard.press("End");
        await expect.poll(() => dialog.locator("p").first().evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
        await page.keyboard.press("Tab");
        await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(dialog.locator("p").first()).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(trigger).toBeFocused();
        await expect(dialog).toHaveCount(0);
        await trigger.click();
        await expect(dialog).toBeVisible();
        await dialog.getByRole("button", { name: "Close", exact: true }).click();
        for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({ colorScheme });
            await page.setViewportSize({ width: 760, height: 700 });
            const expand = page.getByRole("button", { name: "Expand Editorial Assistant Panel" });
            if (await expand.isVisible())
                await expand.click();

            await trigger.click();
            const bounds = await dialog.boundingBox();
            expect(bounds!.x).toBeGreaterThanOrEqual(0);
            expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(760);
            expect(bounds!.height).toBeLessThanOrEqual(700);
            await dialog.getByRole("button", { name: "Close", exact: true }).click();
        }

        await page.setViewportSize({ width: 1440, height: 900 });
        await expect(trigger).toBeVisible();
        await page.getByRole("button", { name: "Clear Article selection" }).click();
        await expect(trigger).toHaveCount(0);
        await expect(page.getByRole("combobox", { name: "Editorial guidance" })).toBeFocused();
    }
);


test(
    "editing removes stale scope without interrupting guidance or requiring recovery",
    async ({ page }) => {
        const editor = await createArticle(page);
        await selectPassage(editor);
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.fill("E2E selection question");
        await editor.press("ControlOrMeta+End");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
        await editor.pressSequentially(" Edited.");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        const send = page.getByRole("button", { name: "Send editorial request" });
        await expect(send).toBeEnabled();
        await expect(composer).toContainText("E2E selection question");
        await expect(page.getByText(invalidMessage, { exact: true })).toHaveCount(0);
        await selectPassage(editor);
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
        const submitted = nextRequest(page);
        await send.click();
        expect((await submitted).postDataJSON().scope).toMatchObject(
            { kind: "selection", startOffset: source.indexOf(passage), endOffset: source.indexOf(passage) + passage.length }
        );
        await expect(page.getByRole("button", { name: "Stop editorial request" })).toHaveCount(0);
        await selectPassage(editor);
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
        await editor.press("Backspace");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        await composer.fill("Please review this Article.");
        const whole = nextRequest(page);
        await send.click();
        expect((await whole).postDataJSON().scope.kind).toBe("article");
    }
);


test(
    "Select All deliberately recaptures a cleared scope even when the editor range is unchanged",
    async ({ page }) => {
        const editor = await createArticle(page);
        await editor.press("ControlOrMeta+A");
        const trigger = page.getByRole("button", { name: "Inspect selected passage" });
        await expect(trigger).toBeVisible();
        await page.getByRole("button", { name: "Clear Article selection" }).click();
        await expect(trigger).toHaveCount(0);
        await editor.press("ControlOrMeta+A");
        await expect(trigger).toBeVisible();
    }
);


test(
    "focusing a formatted selection never adopts its changed text without reselection",
    async ({ page }) => {
        const editor = await createArticle(page);
        await selectPassage(editor);
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
        await page.getByRole("button", { name: "Bold", exact: true }).click();
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.fill("Pending selected request");
        await editor.focus();
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
        await selectPassage(editor);
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
    }
);


test(
    "switching Articles keeps each pending selected request separate and restores guidance without stale scope",
    async ({ page }) => {
        const editor = await createArticle(page);
        await selectPassage(editor);
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.fill("Pending selected request");
        const firstRow = page.locator("[data-library-article][aria-current=page]");
        const originalArticle = await firstRow.elementHandle();
        await page.getByRole("button", { name: "New article", exact: true }).click();
        await expect(editor).toHaveText("");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        await expect(composer).toHaveText("");
        await originalArticle!.click();
        await expect(editor).toContainText(passage);
        await expect(composer).toContainText("Pending selected request");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
        await selectPassage(editor);
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
    }
);


test(
    "empty and whitespace ranges leave guidance ready to send",
    async ({ page }) => {
        const editor = await createArticle(page);
        await editor.fill("Before   after");
        await selectPassage(editor, "   ");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        const composer = page.getByRole("combobox", { name: "Editorial guidance" });
        await composer.fill("Pending selected request");
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
        await selectPassage(editor, "Before   after");
        await expect(page.getByText(invalidMessage, { exact: true })).toHaveCount(0);
        await editor.press("Backspace");
        await expect(editor).toHaveText("");
        await expect(page.getByRole("button", { name: "Inspect selected passage" })).toHaveCount(0);
        await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
        await expect(composer).toContainText("Pending selected request");
    }
);


for (const activation of ["normal", "ctrl", "keyboard", "ctrl-keyboard", "menu", "ctrl-menu", "keyboard-menu"] as const) {
    test(
        `selected scope is identical for ${activation} Skill activation`,
        async ({ page }) => {
            const editor = await createArticle(page);
            await selectPassage(editor);
            await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
            const submitted = nextRequest(page);
            if (activation.endsWith("menu")) {
                await editor.press("Shift+F10");
                await page.getByRole("menuitem", { name: "Skills", exact: true }).click();
                const skill = page.getByRole("menuitem", { name: "Improve flow and clarity", exact: true });
                if (activation === "keyboard-menu") {
                    await skill.focus();
                    await skill.press("Enter");
                } else {
                    await skill.click({ modifiers: activation === "ctrl-menu" ? ["Control"] : [] });
                }
            } else {
                await page.getByRole("button", { name: "Quick actions" }).click();
                await expect(page.getByRole("option", { name: "Check facts and sources" })).toHaveCount(0);
                const skill = page.getByRole("option", { name: "Improve flow and clarity" });
                if (activation === "keyboard" || activation === "ctrl-keyboard") {
                    await skill.focus();
                    await skill.press(activation === "ctrl-keyboard" ? "Control+Enter" : "Enter");
                } else {
                    await skill.click({ modifiers: activation === "ctrl" ? ["Control"] : [] });
                }
            }

            if (activation === "normal" || activation === "keyboard" || activation === "menu" || activation === "keyboard-menu") {
                await expect(page.getByRole("button", { name: "Inspect selected passage" })).toBeVisible();
                await page.getByRole("button", { name: "Send editorial request" }).click();
            }

            const input = (await submitted).postDataJSON();
            expect(input.explicitSkillId).toBe("flow_and_clarity");
            expect(input.scope).toMatchObject({ kind: "selection", startOffset: source.indexOf(passage), endOffset: source.indexOf(passage) + passage.length });
            expect(input).not.toHaveProperty("content");
            await expect(page.getByRole("button", { name: "Review Proposal", exact: true }).last()).toBeVisible();
            await expect(editor).toContainText(passage);
        }
    );
}

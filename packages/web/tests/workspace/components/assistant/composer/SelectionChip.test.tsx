import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SelectionChip } from "../../../../../src/workspace/components/assistant/composer/SelectionChip.js";
import { renderLocalized } from "../../../EditorialWorkspace.test-utils.js";


beforeEach(
    () => {
        HTMLDialogElement.prototype.showModal = function () {
            this.setAttribute("open", "");
        };
        HTMLDialogElement.prototype.close = function () {
            this.removeAttribute("open");
        };
    }
);
afterEach(cleanup);


// Product scenarios: workspace.assistant.selection-inspection
it(
    "opens the complete passage from keyboard, restores focus on dismissal and keeps clear separate",
    async () => {
        const user = userEvent.setup();
        const clear = vi.fn();
        const selection = {
            articleId: "one",
            fingerprint: "fingerprint",
            preview: "First line.\nLast line beyond the compact preview.",
            startOffset: 0,
            endOffset: 48,
        };
        renderLocalized(<SelectionChip selection={selection} clearSelection={clear} />);
        const trigger = screen.getByRole("button", { name: "Inspect selected passage" });
        trigger.focus();
        await user.keyboard("{Enter}");
        const dialog = screen.getByRole("dialog", { name: "Article selection" });
        expect(dialog.querySelector("p")?.textContent).toBe(selection.preview);
        expect(document.activeElement).toBe(dialog.querySelector("p"));
        fireEvent(dialog, new Event("cancel", { cancelable: true }));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(document.activeElement).toBe(trigger);
        expect(clear).not.toHaveBeenCalled();
        await user.click(trigger);
        await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
        expect(document.activeElement).toBe(trigger);
        await user.click(screen.getByRole("button", { name: "Clear Article selection" }));
        expect(clear).toHaveBeenCalledOnce();
    }
);

import { createEditorNoteAnchor } from "@skladno/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { expect, it } from "vitest";
import { messages } from "../../../../../src/i18n/messages.js";
import { AssistantEditorNotes } from "../../../../../src/workspace/components/assistant/composer/AssistantEditorNotes.js";


it(
    "discloses the included notes and passage context through an accessible animated region",
    () => {
        const notes = [{ id: "note", text: "Keep the metaphor", version: 1, anchor: createEditorNoteAnchor("selected", 0, 8, "selected") }];
        render(<IntlProvider locale="en" messages={messages}><AssistantEditorNotes notes={notes} /></IntlProvider>);
        const trigger = screen.getByRole("button");
        const region = document.getElementById(trigger.getAttribute("aria-controls")!);
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(region?.getAttribute("aria-hidden")).toBe("true");
        fireEvent.click(trigger);
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        expect(region?.getAttribute("aria-hidden")).toBe("false");
        expect(screen.getByText("selected")).toBeTruthy();
        expect(screen.getByText("Keep the metaphor")).toBeTruthy();
        fireEvent.click(trigger);
        expect(region?.getAttribute("aria-hidden")).toBe("true");
    }
);

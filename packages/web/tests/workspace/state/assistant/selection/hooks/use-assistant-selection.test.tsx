import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAssistantSelection } from "../../../../../../src/workspace/state/assistant/selection/hooks/use-assistant-selection.js";


afterEach(
    () => {
        cleanup();
        vi.restoreAllMocks();
    }
);

const snapshot = { markdown: "First passage. Last passage.", preview: "First passage.", startOffset: 0, endOffset: 14 };


// Product scenarios: workspace.assistant.selection-deselection
it(
    "preserves scope on caret collapse and drops it on edit, even after undo",
    async () => {
        const { result, rerender } = renderHook(useAssistantSelection, { initialProps: { selectedArticleId: "one", content: snapshot.markdown } });
        act(() => result.current.onSelectionChange(snapshot));
        await waitFor(() => expect(result.current.assistantSelection?.fingerprint).not.toBe(""));
        act(() => result.current.onSelectionChange(undefined));
        expect(result.current.assistantSelection?.invalidated).toBe(false);
        rerender({ selectedArticleId: "one", content: `${snapshot.markdown} Edited.` });
        act(() => result.current.onSelectionChange(undefined));
        expect(result.current.assistantSelection).toBeUndefined();
        rerender({ selectedArticleId: "one", content: snapshot.markdown });
        expect(result.current.assistantSelection).toBeUndefined();
        act(() => result.current.onSelectionChange(snapshot));
        await waitFor(() => expect(result.current.assistantSelection?.fingerprint).not.toBe(""));
        act(() => result.current.clearAssistantSelection());
        expect(result.current.assistantSelection).toBeUndefined();
    }
);


it(
    "drops scope on Article switching and ignores late selection fingerprints",
    async () => {
        let finish: ((value: ArrayBuffer) => void) | undefined;
        vi.spyOn(crypto.subtle, "digest").mockImplementation(
            () => new Promise<ArrayBuffer>(
                (resolve) => {
                    finish = resolve;
                }
            )
        );
        const { result, rerender } = renderHook(useAssistantSelection, { initialProps: { selectedArticleId: "one", content: snapshot.markdown } });
        act(() => result.current.onSelectionChange(snapshot));
        expect(result.current.assistantSelection?.fingerprint).toBe("");
        rerender({ selectedArticleId: "two", content: snapshot.markdown });
        await act(async () => finish?.(new ArrayBuffer(32)));
        expect(result.current.assistantSelection).toBeUndefined();
        rerender({ selectedArticleId: "one", content: snapshot.markdown });
        expect(result.current.assistantSelection).toBeUndefined();
    }
);


it(
    "does not resurrect a selection cleared before fingerprinting completes",
    async () => {
        let finish: ((value: ArrayBuffer) => void) | undefined;
        vi.spyOn(crypto.subtle, "digest").mockImplementation(
            () => new Promise<ArrayBuffer>(
                (resolve) => {
                    finish = resolve;
                }
            )
        );
        const { result } = renderHook(useAssistantSelection, { initialProps: { selectedArticleId: "one", content: snapshot.markdown } });
        act(() => result.current.onSelectionChange(snapshot));
        act(() => result.current.clearAssistantSelection());
        await act(async () => finish?.(new ArrayBuffer(32)));
        expect(result.current.assistantSelection).toBeUndefined();
    }
);


it(
    "drops invalid ranges without requiring recovery",
    async () => {
        const { result } = renderHook(useAssistantSelection, { initialProps: { selectedArticleId: "one", content: snapshot.markdown } });
        act(() => result.current.onSelectionChange({ ...snapshot, endOffset: 100 }));
        await waitFor(() => expect(result.current.assistantSelection?.fingerprint).not.toBe(""));
        expect(result.current.assistantSelection).toBeUndefined();
        act(() => result.current.onSelectionChange(undefined));
        expect(result.current.assistantSelection).toBeUndefined();
    }
);

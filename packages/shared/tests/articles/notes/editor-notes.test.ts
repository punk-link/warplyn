import assert from "node:assert/strict";
import test from "node:test";
import { createEditorNoteAnchor, getRelevantEditorNotes, isEditorNoteChange, resolveEditorNoteAnchor } from "../../../src/articles/notes/editor-notes.js";

test(
    "anchors follow unchanged context and reject edited, missing, and ambiguous passages",
    () => {
        const source = "before selected after";
        const anchor = createEditorNoteAnchor(source, 7, 15, "selected");
        assert.deepEqual(resolveEditorNoteAnchor(source, anchor), { startOffset: 7, endOffset: 15 });
        assert.deepEqual(resolveEditorNoteAnchor("New paragraph. " + source, anchor), { startOffset: 22, endOffset: 30 });
        assert.equal(resolveEditorNoteAnchor("before changed after", anchor), undefined);
        assert.deepEqual(resolveEditorNoteAnchor("unrelated selected passage", anchor), { startOffset: 10, endOffset: 18 });
        assert.equal(resolveEditorNoteAnchor(source + " " + source, anchor), undefined);
        assert.equal(resolveEditorNoteAnchor("", anchor), undefined);
    }
);

test(
    "nearby edits preserve a unique exact word and repeated quotes still require unique context",
    () => {
        const source = "Original introduction. волчизм. Original conclusion.";
        const start = source.indexOf("волчизм");
        const anchor = createEditorNoteAnchor(source, start, start + 7, "волчизм");
        for (const content of [
            source.replace("Original introduction", "Revised introduction"),
            source.replace("Original conclusion", "Revised conclusion"),
            "Completely revised before волчизм and after.",
        ]) {
            const offset = content.indexOf(anchor.quote);
            assert.deepEqual(resolveEditorNoteAnchor(content, anchor), { startOffset: offset, endOffset: offset + 7 });
        }

        assert.equal(resolveEditorNoteAnchor("Revised волчизм and another волчизм.", anchor), undefined);
        const repeated = source + " Other волчизм elsewhere.";
        assert.deepEqual(resolveEditorNoteAnchor(repeated, anchor), { startOffset: start, endOffset: start + 7 });
    }
);

test(
    "only attached overlapping notes accompany a selection",
    () => {
        const content = "one two three";
        const notes = [
            { id: "one", version: 1, text: "First guidance", anchor: createEditorNoteAnchor(content, 0, 3, "one") },
            { id: "two", version: 1, text: "Second guidance", anchor: createEditorNoteAnchor(content, 4, 7, "two") },
        ];
        assert.deepEqual(getRelevantEditorNotes(notes, content, { kind: "selection", startOffset: 2, endOffset: 4 }), [notes[0]]);
        assert.deepEqual(getRelevantEditorNotes(notes, content, { kind: "selection", startOffset: 3, endOffset: 4 }), []);
        assert.deepEqual(getRelevantEditorNotes(notes, content, { kind: "article" }), notes);
        assert.deepEqual(getRelevantEditorNotes(notes, "missing", { kind: "article" }), []);
    }
);

test(
    "note mutations validate all untrusted fields and bounds",
    () => {
        const change = { kind: "save", id: "note", expectedVersion: 0, text: "Guide", anchor: createEditorNoteAnchor("text", 0, 4, "text") };
        assert.equal(isEditorNoteChange(change), true);
        for (const invalid of [
            null,
            {},
            { ...change, expectedVersion: -1 },
            { ...change, expectedVersion: 0.5 },
            { ...change, text: " " },
            { ...change, text: "x".repeat(10001) },
            { ...change, anchor: { ...change.anchor, before: "x".repeat(65) } },
            { ...change, anchor: { ...change.anchor, quote: "" } },
            { kind: "remove", id: "note", expectedVersion: 0 }
        ])
            assert.equal(isEditorNoteChange(invalid), false);

        assert.equal(isEditorNoteChange({ kind: "remove", id: "note", expectedVersion: 1 }), true);
    }
);

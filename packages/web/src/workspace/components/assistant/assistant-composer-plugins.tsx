export { PickerKeyboard } from "./composer/plugins/PickerKeyboard.js";
export { PlainTextPaste } from "./composer/plugins/PlainTextPaste.js";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
    $createParagraphNode,
    $createTextNode,
    $getRoot,
    $getSelection,
    $isElementNode,
    $isRangeSelection,
    SKIP_DOM_SELECTION_TAG,
    type LexicalNode,
} from "lexical";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { AssistantComposerValue } from "./assistant-composer-value.js";
import { $createAssistantSkillTagNode, $isAssistantSkillTagNode, type AssistantComposerSkill, type AssistantSkillTagNode } from "./AssistantSkillTagNode.js";


function composerValue(): AssistantComposerValue {
    const blocks = $getRoot().getChildren();
    let guidance = "";
    let selectedSkill: AssistantComposerSkill | undefined;
    let skillOffset = 0;

    blocks.forEach(
        (block, index) => {
            const children = $isElementNode(block) ? block.getChildren() : [block];
            for (const child of children) {
                if ($isAssistantSkillTagNode(child)) {
                    selectedSkill = child.getSkill();
                    skillOffset = guidance.length;
                } else {
                    guidance += child.getTextContent();
                }
            }

            if (index < blocks.length - 1)
                guidance += "\n";
        }
    );

    return { guidance, selectedSkill, skillOffset, caretOffset: composerCaretOffset(guidance.length) };
}


function composerCaretOffset(fallback: number): number {
    const selection = $getSelection();
    if (!$isRangeSelection(selection))
        return fallback;

    const anchor = selection.anchor;
    const blocks = $getRoot().getChildren();
    let offset = 0;
    for (let index = 0; index < blocks.length; index += 1) {
        const block = blocks[index];
        const children = $isElementNode(block) ? block.getChildren() : [block];
        const result = findCaretOffsetInBlock(block.getKey(), children, offset, anchor);
        if (result.caretOffset !== undefined)
            return result.caretOffset;

        offset = result.nextOffset;

        if (index < blocks.length - 1)
            offset += 1;
    }

    return fallback;
}


function findCaretOffsetInBlock(
    blockKey: string,
    children: LexicalNode[],
    startOffset: number,
    anchor: { key: string; type: "element" | "text"; offset: number },
) {
    if (anchor.key === blockKey && anchor.type === "element")
        return { caretOffset: startOffset + children.slice(0, anchor.offset).reduce((length, child) => length + child.getTextContent().length, 0), nextOffset: startOffset };

    let nextOffset = startOffset;
    for (const child of children) {
        if (child.getKey() === anchor.key)
            return { caretOffset: nextOffset + (anchor.type === "text" ? anchor.offset : 0), nextOffset };

        nextOffset += child.getTextContent().length;
    }

    return { nextOffset };
}


function setComposerValue(value: AssistantComposerValue): AssistantSkillTagNode | undefined {
    const root = $getRoot();
    root.clear();
    let offset = 0;
    let tag: AssistantSkillTagNode | undefined;
    const lines = value.guidance.split("\n");
    for (const [index, line] of lines.entries()) {
        const paragraph = $createParagraphNode();
        const lineEnd = offset + line.length;
        if (value.selectedSkill !== undefined && value.skillOffset >= offset && value.skillOffset <= lineEnd)
            tag = appendSkillTag(paragraph, line, value.skillOffset - offset, value.selectedSkill);
        else if (line)
            paragraph.append($createTextNode(line));

        root.append(paragraph);
        offset = lineEnd + (index < lines.length - 1 ? 1 : 0);
    }

    return tag;
}


function appendSkillTag(
    paragraph: ReturnType<typeof $createParagraphNode>,
    line: string,
    offset: number,
    skill: NonNullable<AssistantComposerValue["selectedSkill"]>,
): AssistantSkillTagNode {
    if (offset)
        paragraph.append($createTextNode(line.slice(0, offset)));

    const tag = $createAssistantSkillTagNode(skill);
    paragraph.append(tag);
    if (offset < line.length)
        paragraph.append($createTextNode(line.slice(offset)));

    return tag;
}


export function ComposerBridge({ value, onChange }: { value: AssistantComposerValue; onChange: (value: AssistantComposerValue) => void }) {
    const [editor] = useLexicalComposerContext();
    const { guidance, selectedSkill, skillOffset, caretOffset } = value;
    const latestValue = useRef(value);
    latestValue.current = value;

    useLayoutEffect(
        () => {
            let insertedTag = false;
            editor.update(
                () => {
                    const current = composerValue();
                    if (current.guidance === guidance && current.selectedSkill === selectedSkill && current.skillOffset === skillOffset) {
                        if (!$getSelection())
                            $getRoot().selectEnd();

                        return;
                    }

                    const tag = setComposerValue({ guidance, selectedSkill, skillOffset, caretOffset });
                    tag?.selectNext();
                    insertedTag = tag !== undefined;
                },
                { tag: selectedSkill === undefined ? ["assistant-composer-external", SKIP_DOM_SELECTION_TAG] : "assistant-composer-external" }
            );

            if (insertedTag)
                editor.focus();
        },
        [caretOffset, editor, guidance, selectedSkill, skillOffset]
    );

    useEffect(
        () => editor.registerUpdateListener(
            ({ editorState, tags }) => {
                if (tags.has("assistant-composer-external"))
                    return;

                editorState.read(
                    () => {
                        const next = composerValue();
                        const current = latestValue.current;
                        if (next.guidance !== current.guidance || next.selectedSkill !== current.selectedSkill || next.skillOffset !== current.skillOffset || next.caretOffset !== current.caretOffset)
                            onChange(next);
                    }
                );
            }
        ),
        [editor, onChange]
    );

    return null;
}


export type { AssistantComposerValue } from "./assistant-composer-value.js";
export type { AssistantSkillPickerControls } from "./assistant-skill-picker-controls.js";

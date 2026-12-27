import { $createCodeNode, CodeNode } from "@lexical/code";
import { $isListNode, type ListType } from "@lexical/list";
import { $createParagraphNode, $getSelection, $isElementNode, $isRangeSelection, type ElementNode, type LexicalEditor } from "lexical";
import { $createHeadingNode, $createQuoteNode, $isHeadingNode, $isQuoteNode } from "@lexical/rich-text";
import type { BlockType } from "./contracts/editor-block-type.js";


export function $setBlockType(type: BlockType) {
    const selection = $getSelection();
    if (!$isRangeSelection(selection))
        return;

    const blocks = new Map<string, ElementNode>();
    for (const node of selection.getNodes()) {
        const block = node.getTopLevelElementOrThrow();
        if (!$isElementNode(block))
            continue;

        blocks.set(block.getKey(), block);
    }

    for (const block of blocks.values())
        block.replace($createBlock(type), true);
}


function $createBlock(type: BlockType): ElementNode {
    if (type.startsWith("h"))
        return $createHeadingNode(type as "h1");

    if (type === "quote")
        return $createQuoteNode();

    if (type === "code")
        return $createCodeNode();

    return $createParagraphNode();
}


export function getCurrentBlock(editor: LexicalEditor): BlockType {
    let value: BlockType = "paragraph";
    editor.getEditorState().read(
        () => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection))
                return;

            const node = selection.anchor.getNode().getTopLevelElementOrThrow();
            if ($isHeadingNode(node))
                value = node.getTag() as BlockType;
            else if ($isQuoteNode(node))
                value = "quote";
            else if (node instanceof CodeNode)
                value = "code";
        }
    );

    return value;
}


export function getCurrentListType(editor: LexicalEditor): ListType | undefined {
    let value: ListType | undefined;
    editor.getEditorState().read(
        () => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection))
                return;

            const node = selection.anchor.getNode();
            const list = $isListNode(node)
                ? node
                : node.getParents().find($isListNode);
            value = list?.getListType();
        }
    );

    return value;
}


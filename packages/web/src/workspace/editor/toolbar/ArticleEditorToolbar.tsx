import { ArticleEditorToolbarControls } from "./ArticleEditorToolbarControls.js";
import type { BlockType } from "../formatting/contracts/editor-block-type.js";
import { $setBlockType, getCurrentBlock, getCurrentListType } from "../formatting/editor-block-format.js";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { $isLinkNode } from "@lexical/link";
import { $insertList, $isListNode, $removeList, type ListType } from "@lexical/list";
import { $getSelection, $isRangeSelection, $setSelection, type BaseSelection, type LexicalEditor, type TextFormatType } from "lexical";
import { useIntl } from "react-intl";
import { isSupportedArticleLink } from "../clipboard/paste-constants.js";


export function ArticleEditorToolbar({ editor, openLink, children }: { editor: LexicalEditor; openLink: () => void; children?: ReactNode }) {
    const intl = useIntl();
    const [block, setBlock] = useState<BlockType>("paragraph");
    const [formats, setFormats] = useState<Set<string>>(new Set());
    const [listType, setListType] = useState<ListType>();
    const [linkActive, setLinkActive] = useState(false);
    const [linkUrl, setLinkUrl] = useState("");
    const savedBlockSelection = useRef<BaseSelection | null>(null);

    useEffect(
        () => editor.registerUpdateListener(
            () => editor.getEditorState().read(
                () => {
                    const selection = $getSelection();
                    if ($isRangeSelection(selection)) {
                        setFormats(new Set(["bold", "italic", "strikethrough", "code"].filter((format) => selection.hasFormat(format as "bold"))));

                        const node = selection.anchor.getNode();
                        const link = $isLinkNode(node)
                            ? node
                            : node.getParents().find($isLinkNode);
                        const url = link?.getURL() ?? "";

                        setLinkActive(Boolean(link));
                        setLinkUrl(isSupportedArticleLink(url) ? url : "");
                    } else {
                        setLinkActive(false);
                        setLinkUrl("");
                    }

                    setBlock(getCurrentBlock(editor));
                    setListType(getCurrentListType(editor));
                }
            )
        ),
        [editor]
    );

    const activate = (action: () => void) => {
        action();
        editor.focus();
    };


    function rememberBlockSelection() {
        editor.getEditorState().read(
            () => {
                const selection = $getSelection();
                savedBlockSelection.current = selection?.clone() ?? null;
            }
        );
    }


    function applyBlockType(type: BlockType) {
        editor.update(
            () => {
                if (savedBlockSelection.current)
                    $setSelection(savedBlockSelection.current.clone());

                $setBlockType(type);
            }
        );

        savedBlockSelection.current = null;
        editor.focus();
    }


    function applyTextFormat(format: TextFormatType) {
        editor.update(
            () => {
                const selection = $getSelection();
                if ($isRangeSelection(selection))
                    selection.formatText(format);
            }
        );

        editor.focus();
    }


    function applyList(type: ListType) {
        editor.update(
            () => {
                const selection = $getSelection();
                if (!$isRangeSelection(selection))
                    return;

                const node = selection.anchor.getNode();
                const list = $isListNode(node)
                    ? node
                    : node.getParents().find($isListNode);

                if (list?.getListType() === type)
                    $removeList();
                else
                    $insertList(type);
            }
        );

        editor.focus();
    }


    const handleKeyNavigation = (event: KeyboardEvent<HTMLDivElement>) => {
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>("a,button:not(:disabled),select:not(:disabled)")];
        const index = items.indexOf(document.activeElement as HTMLElement);

        if (event.key === "Home") {
            event.preventDefault();
            items[0]?.focus();
        }

        if (event.key === "End") {
            event.preventDefault();
            items.at(-1)?.focus();
        }

        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            items[(index + (event.key === "ArrowRight" ? 1 : items.length - 1)) % items.length]?.focus();
        }
    };


    return <div className="shrink-0 overflow-x-auto bg-editor-surface px-4 py-1 [scrollbar-width:thin]">
        <div
            data-focus-area="formatting-toolbar"
            role="toolbar"
            aria-label={intl.formatMessage({ id: "editor.formatting" })}
            onKeyDown={handleKeyNavigation}
            className="flex w-max min-w-full items-center gap-1">
            <ArticleEditorToolbarControls
                snapshot={{ block, formats, listType, linkActive, linkUrl }}
                actions={{ rememberBlockSelection, applyBlockType, applyTextFormat, applyList, openLink: () => activate(openLink) }}>
                {children}
            </ArticleEditorToolbarControls>
        </div>
    </div>;
}

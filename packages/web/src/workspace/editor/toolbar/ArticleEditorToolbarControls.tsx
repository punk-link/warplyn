import type { ListType } from "@lexical/list";
import type { TextFormatType } from "lexical";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { formatKeyBinding } from "@skladno/shared";
import { BoldIcon, CodeIcon, ItalicIcon, LinkIcon, ListIcon, NumberedListIcon, StrikeIcon } from "../../../ui/icons.js";
import { IconButton } from "../../../ui/primitives.js";
import type { BlockType } from "../formatting/contracts/editor-block-type.js";


function getToolbarHint(label: string, shortcut?: string): string {
    if (!shortcut)
        return label;

    const binding = { primary: true, shift: false, alt: false, key: shortcut };
    const platform = typeof navigator === "undefined" ? "" : navigator.platform;
    const hint = formatKeyBinding(binding, platform).replaceAll("+", " + ");

    return `${label} (${hint})`;
}


export function ArticleEditorToolbarControls(
    {
        snapshot,
        actions,
        children,
    }: {
        snapshot: { block: BlockType; formats: Set<string>; listType?: ListType; linkActive: boolean; linkUrl: string };
        actions: {
            rememberBlockSelection: () => void;
            applyBlockType: (type: BlockType) => void;
            applyTextFormat: (format: TextFormatType) => void;
            applyList: (type: ListType) => void;
            openLink: () => void;
        };
        children?: ReactNode;
    }
) {
    const intl = useIntl();
    const { block, formats, listType, linkActive, linkUrl } = snapshot;
    const { rememberBlockSelection, applyBlockType, applyTextFormat, applyList, openLink } = actions;
    const controls = [
        ["editor.bold", BoldIcon, "bold", "b"],
        ["editor.italic", ItalicIcon, "italic", "i"],
        ["editor.strikethrough", StrikeIcon, "strikethrough"],
        ["editor.inlineCode", CodeIcon, "code"],
    ] as const;

    return <>
        <BlockStyleControl block={block} rememberBlockSelection={rememberBlockSelection} applyBlockType={applyBlockType} />
        {controls.map(
            ([label, Icon, format, shortcut]) => {
                const controlLabel = intl.formatMessage({ id: label });
                return <IconButton
                    variant="toolbar"
                    key={format}
                    data-editor-command={format}
                    type="button"
                    label={controlLabel}
                    title={getToolbarHint(controlLabel, shortcut)}
                    aria-pressed={formats.has(format)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => applyTextFormat(format)}><Icon />
                </IconButton>;
            }
        )}
        <LinkControls active={linkActive} url={linkUrl} open={openLink} />
        <ListControls listType={listType} applyList={applyList} />
        {children && <>
            <span aria-hidden="true" className="mx-2 h-6 shrink-0 border-l border-border" />
            {children}
        </>}
    </>;
}


function BlockStyleControl(
    {
        block,
        rememberBlockSelection,
        applyBlockType,
    }: {
        block: BlockType;
        rememberBlockSelection: () => void;
        applyBlockType: (type: BlockType) => void;
    }
) {
    const intl = useIntl();

    return <select
        data-focus-area-entry
        data-editor-block-style
        aria-label={intl.formatMessage({ id: "editor.blockStyle" })}
        title={intl.formatMessage({ id: "editor.blockStyle" })}
        value={block}
        onMouseDown={rememberBlockSelection}
        onChange={(event) => applyBlockType(event.target.value as BlockType)}
        className="min-h-9 rounded-control border border-border bg-surface-raised px-2 text-xs text-ink focus-visible:outline focus-visible:outline-brand">
        <option value="paragraph">{intl.formatMessage({ id: "editor.paragraph" })}</option>
        {[1, 2, 3, 4, 5, 6].map((level) => <option key={level} value={`h${level}`}>{intl.formatMessage({ id: "editor.heading" }, { level })}</option>)}
        <option value="quote">{intl.formatMessage({ id: "editor.blockQuote" })}</option>
        <option value="code">{intl.formatMessage({ id: "editor.codeBlock" })}</option>
    </select>;
}


function LinkControls({ active: linkActive, url: linkUrl, open: openLink }: { active: boolean; url: string; open: () => void }) {
    const intl = useIntl();
    return <>
        <IconButton
            variant="toolbar"
            type="button"
            label={intl.formatMessage({ id: "editor.link" })}
            data-editor-command="link"
            title={intl.formatMessage({ id: "editor.link" })}
            aria-pressed={linkActive}
            onMouseDown={(event) => event.preventDefault()}
            onClick={openLink}>
            <LinkIcon />
        </IconButton>
        {linkUrl && (
            <a
                href={linkUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={intl.formatMessage({ id: "editor.openLink" }, { url: linkUrl })}
                className={("inline-flex min-h-9 max-w-32 items-center truncate rounded-control px-2 text-xs font-semibold " +
                        "text-brand underline underline-offset-2 hover:bg-brand-soft")}>
                {linkUrl}
            </a>
        )}
    </>;
}


function ListControls({ listType, applyList }: { listType?: ListType; applyList: (type: ListType) => void }) {
    const intl = useIntl();
    return <>
        <IconButton
            variant="toolbar"
            type="button"
            label={intl.formatMessage({ id: "editor.bulletedList" })}
            data-editor-command="bullet"
            title={intl.formatMessage({ id: "editor.bulletedList" })}
            aria-pressed={listType === "bullet"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyList("bullet")}>
            <ListIcon />
        </IconButton>
        <IconButton
            variant="toolbar"
            type="button"
            label={intl.formatMessage({ id: "editor.numberedList" })}
            data-editor-command="number"
            title={intl.formatMessage({ id: "editor.numberedList" })}
            aria-pressed={listType === "number"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyList("number")}>
            <NumberedListIcon />
        </IconButton>
    </>;
}

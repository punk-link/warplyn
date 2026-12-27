import { useArticleContextMenu } from "./hooks/use-article-context-menu.js";
import { handleEditorContextMenuKeyDown } from "./handle-editor-context-menu-key-down.js";


import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { $getRoot, REDO_COMMAND, UNDO_COMMAND, type LexicalEditor } from "lexical";

import { getSkillPresentation } from "../../../i18n/skill-presentation.js";
import { ArticleEditorToolbar } from "../toolbar/ArticleEditorToolbar.js";


export function ArticleEditorContextMenu({ editor, openLink }: { editor: LexicalEditor; openLink: () => void }) {
    const model = useArticleContextMenu(editor);
    if (!model.position)
        return null;

    return createPortal(<ArticleContextMenuSurface editor={editor} openLink={openLink} model={model} />, document.body);
}


const itemClass = "min-h-9 w-full rounded-control px-2 text-left text-xs hover:bg-brand-soft " +
        "focus-visible:outline focus-visible:outline-brand disabled:opacity-50";


function ArticleContextMenuSurface(
    {
        editor,
        openLink,
        model,
    }: {
        editor: LexicalEditor;
        openLink: () => void;
        model: ReturnType<typeof useArticleContextMenu>;
    }
) {
    const intl = useIntl();
    const { position, submenu, menu, catalog, controls: { setSubmenu }, commands: { close, restore } } = model;
    const compatibleSkills = (catalog?.skills ?? []).filter((skill) => (skill.scopes ?? ["article", "selection"]).includes("selection"));
    const skills = [
        ...compatibleSkills.filter((skill) => skill.reference.source === "built-in"),
        ...compatibleSkills.filter((skill) => skill.reference.source !== "built-in")
            .sort((a, b) => a.name.localeCompare(b.name, intl.locale) || a.reference.id.localeCompare(b.reference.id))
    ];


    return <div
        ref={menu}
        data-editor-context-menu
        role="menu"
        aria-label={intl.formatMessage({ id: submenu === "skills" ? "editor.skills" : "editor.contextMenu" })}
        style={position}
        className={("fixed z-50 max-h-screen w-64 max-w-full overflow-auto rounded-control " +
            "border border-border bg-surface-raised p-1 shadow-raised")}
        onClick={(event) => {
            if (submenu === "formatting" && event.target instanceof Element && event.target.closest("button[data-editor-command]"))
                close(false);
        }}
        onChange={() => {
            if (submenu === "formatting")
                close(false);
        }}
        onBlur={(event) => {
            if (event.relatedTarget && event.relatedTarget !== editor.getRootElement() && !event.currentTarget.contains(event.relatedTarget)) {
                close(false);
                return;
            }

            window.requestAnimationFrame(
                () => {
                    if (document.activeElement === editor.getRootElement())
                        menu.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus();
                }
            );
        }}
        onKeyDown={(event) => handleEditorContextMenuKeyDown(event, { submenu, setSubmenu, close })}>
        {!submenu && <EditorDefaultContextActions editor={editor} model={model} />}
        {submenu === "formatting" && (
            <ArticleEditorToolbar editor={editor} openLink={() => {
                close(false);
                restore();
                editor.focus();
                openLink();
            }} />
        )}
        {submenu === "skills" && skills.map(
            (skill, index) => (
                <div key={skill.reference.id}>
                    {index > 0 && skill.reference.source !== skills[index - 1]?.reference.source && <div role="separator" className="border-t border-border" />}
                    <button
                        role="menuitem"
                        className={itemClass}
                        onClick={(event) => {
                            restore();
                            catalog?.prepare(skill, event.ctrlKey);
                            close(false);
                        }}>{getSkillPresentation(skill, intl).name}
                    </button>
                </div>
            )
        )}
    </div>;
}


function EditorDefaultContextActions({ editor, model }: { editor: LexicalEditor; model: ReturnType<typeof useArticleContextMenu> }) {
    const intl = useIntl();
    const { notes, state: { hasSelection }, controls: { setSubmenu }, commands: { action, restore, close } } = model;
    return <>
        {notes && (
            <button
                role="menuitem"
                className={itemClass}
                disabled={!hasSelection}
                onClick={() => {
                    restore();
                    close(false);
                    notes.add();
                }}>{intl.formatMessage({ id: "notes.add" })}
            </button>
        )}
        <EditorHistoryActions editor={editor} model={model} />
        <EditorClipboardActions model={model} />
        <button role="menuitem" className={itemClass} onClick={() => action(
            () => editor.update(
                () => {
                    $getRoot().select(0, $getRoot().getChildrenSize());
                }
            )
        )}>{intl.formatMessage({ id: "keyBindings.selectAll" })}
        </button>
        <button
            role="menuitem"
            aria-haspopup="menu"
            data-editor-submenu="formatting"
            className={itemClass}
            onClick={() => {
                setSubmenu("formatting");
            }}>{intl.formatMessage({ id: "editor.formatting" })}
        </button>
        <button
            role="menuitem"
            aria-haspopup="menu"
            data-editor-submenu="skills"
            className={itemClass}
            disabled={!hasSelection}
            onClick={() => setSubmenu("skills")}>{intl.formatMessage({ id: "editor.skills" })}
        </button>
    </>;
}


function EditorClipboardActions({ model }: { model: ReturnType<typeof useArticleContextMenu> }) {
    const intl = useIntl();
    const { state: { hasSelection, clipboardError }, commands: { action, paste } } = model;
    return <>
        {(["cut", "copy"] as const).map(
            (command) => (
                <button
                    key={command}
                    role="menuitem"
                    className={itemClass}
                    disabled={!hasSelection}
                    onClick={() => action(
                        () => {
                            document.execCommand(command);
                        }
                    )}>
                    {intl.formatMessage({ id: command === "cut" ? "keyBindings.cut" : "keyBindings.copy" })}
                </button>
            )
        )}
        <button
            role="menuitem"
            className={itemClass}
            disabled={!navigator.clipboard?.readText}
            onClick={paste}>{intl.formatMessage({ id: "keyBindings.paste" })}
        </button>
        {clipboardError && <p role="alert">{intl.formatMessage({ id: "editor.clipboardFailed" })}</p>}
    </>;
}


function EditorHistoryActions({ editor, model }: { editor: LexicalEditor; model: ReturnType<typeof useArticleContextMenu> }) {
    const intl = useIntl();
    const { state: { canUndo, canRedo }, commands: { action } } = model;
    return <>
        <button
            role="menuitem"
            className={itemClass}
            disabled={!canUndo}
            onClick={() => action(() => editor.dispatchCommand(UNDO_COMMAND, undefined))}>
            {intl.formatMessage({ id: "keyBindings.undo" })}
        </button>
        <button
            role="menuitem"
            className={itemClass}
            disabled={!canRedo}
            onClick={() => action(() => editor.dispatchCommand(REDO_COMMAND, undefined))}>
            {intl.formatMessage({ id: "keyBindings.redo" })}
        </button>
    </>;
}

import { useState } from "react";
import { useScrollbarActivity } from "../../ui/hooks/use-scrollbar-activity.js";
import { useIntl } from "react-intl";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import type { LexicalEditor } from "lexical";
import { ArticleEditorLinkControl } from "./toolbar/ArticleEditorLinkControl.js";
import { EditorNoteMarkers } from "./notes/EditorNoteMarkers.js";
import { AssistantSelectionHighlight } from "./plugins/AssistantSelectionHighlight.js";
import { EditorBridge } from "./plugins/EditorBridge.js";
import { EditorSelectionBridge } from "./plugins/EditorSelectionBridge.js";
import { SupportedPastePlugin } from "./plugins/SupportedPastePlugin.js";
import type { AssistantSelectionSnapshot } from "./selection/contracts/assistant-selection-snapshot.js";


export function ArticleEditorContents({ content, onChange, onSelectionChange, assistantSelection, language }: { content: string; onChange: (value: string) => void; onSelectionChange?: (value: AssistantSelectionSnapshot | undefined) => void; assistantSelection?: string; language?: string }) {
    const intl = useIntl();
    const [editor, setEditor] = useState<LexicalEditor>();
    const showScrollbar = useScrollbarActivity();

    return <>{editor && <ArticleEditorLinkControl editor={editor} />}
        <div data-focus-area="article-editor" onScroll={showScrollbar}
            className="workspace-scroll min-h-0 flex-1 overflow-y-auto bg-editor-surface">
            <div className="min-h-full px-8 pt-7 pb-32">
                <div className="relative mx-auto w-full max-w-3xl">
                    <RichTextPlugin contentEditable={<ContentEditable
                        spellCheck={true}
                        lang={language}
                        data-article-spelling
                        data-focus-area-entry
                        aria-label={intl.formatMessage({ id: "editor.articleDraft" })}
                        className={("min-h-[calc(100vh-16rem)] whitespace-pre-wrap font-editor text-xl leading-8 text-editor-ink outline-none focus-visible:outline " +
                        "focus-visible:outline-brand [&_a]:text-brand [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-border-strong " +
                        "[&_pre]:overflow-x-auto [&_pre]:rounded-control [&_pre]:bg-surface [&_pre]:p-4 [&_pre]:font-mono [&_h1]:text-4xl [&_h2]:text-3xl " +
                        "[&_h3]:text-2xl [&_h4]:text-xl [&_h4]:font-bold [&_h4]:leading-7 [&_h5]:text-lg [&_h5]:font-bold [&_h5]:leading-7 [&_h6]:text-base " +
                        "[&_h6]:font-bold [&_h6]:uppercase [&_h6]:tracking-wide [&_h6]:leading-6")} />} placeholder={<p className="pointer-events-none absolute top-0 text-xl text-muted">{intl.formatMessage({ id: "editor.placeholder" })}</p>} ErrorBoundary={LexicalErrorBoundary} />
                    <HistoryPlugin />
                    <ListPlugin />
                    <LinkPlugin />
                    <SupportedPastePlugin />
                    <EditorBridge content={content} onChange={onChange} onReady={setEditor} />
                    <EditorSelectionBridge onSelectionChange={onSelectionChange} />
                    <AssistantSelectionHighlight active={Boolean(assistantSelection)} />
                    <EditorNoteMarkers content={content} />
                </div>
            </div>
        </div>
    </>;
}

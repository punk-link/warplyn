import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useIntl } from "react-intl";
import type { ArticleStatusBarProps } from "./contracts/article-status-bar-props.js";
import { CopyStatusControl } from "./CopyStatusControl.js";
import { LanguageStatusControl } from "./LanguageStatusControl.js";
import { PublishingProfileStatusControl } from "./PublishingProfileStatusControl.js";
import { RevisionStatusControl } from "./RevisionStatusControl.js";
import { SaveStatus } from "./SaveStatus.js";


type StatusMenu = "revision" | "language" | "profile" | "copy";


export function ArticleStatusBar(props: ArticleStatusBarProps) {
    return <LocalizedArticleStatusBar {...props} />;
}


function LocalizedArticleStatusBar(
    {
        revisionNumber,
        revisionSelector,
        language,
        setLanguage,
        saveState,
        length,
        profile,
        customProfiles,
        setProfile,
        copyMarkdown,
        copyPlainText,
    }: ArticleStatusBarProps
) {
    const intl = useIntl();
    const menus = useStatusMenus();


    return <footer
        ref={menus.ref}
        data-focus-area="article-status"
        onKeyDown={handleStatusKeyDown}
        className="flex h-6 shrink-0 items-center bg-editor-surface px-4 text-xs text-muted"
        aria-label={intl.formatMessage({ id: "status.article" })}>
        <SaveStatus saveState={saveState} />
        <RevisionStatusControl
            revisionNumber={revisionNumber}
            revisionSelector={revisionSelector}
            {...menus.controlsFor("revision")}


        />
        <LanguageStatusControl
            language={language}
            setLanguage={setLanguage}
            {...menus.controlsFor("language")}


        />
        <PublishingProfileStatusControl
            length={length}
            profile={profile}
            customProfiles={customProfiles}
            setProfile={setProfile}
            {...menus.controlsFor("profile")}


        />
        <CopyStatusControl
            copyMarkdown={copyMarkdown}
            copyPlainText={copyPlainText}
            {...menus.controlsFor("copy")}


        />
    </footer>;
}


export type { ArticleStatusBarProps } from "./contracts/article-status-bar-props.js";
export type { RevisionSelector } from "./contracts/revision-selector.js";


function useStatusMenus() {
    const [openMenu, setOpenMenu] = useState<StatusMenu | null>(null);

    const statusBar = useRef<HTMLElement>(null);

    useEffect(
        () => {
            function closeOnOutsideMouseDown(event: MouseEvent) {
                if (event.target instanceof Node && !statusBar.current?.contains(event.target))
                    setOpenMenu(null);
            }


            document.addEventListener("mousedown", closeOnOutsideMouseDown);
            return () => document.removeEventListener("mousedown", closeOnOutsideMouseDown);
        },
        []
    );


    function toggleMenu(menu: StatusMenu) {
        setOpenMenu((current) => current === menu ? null : menu);
    }


    return {
        ref: statusBar,
        controlsFor: (menu: StatusMenu) => ({
            open: openMenu === menu,
            onToggle: () => toggleMenu(menu),
            onOpen: () => setOpenMenu(menu),
            onClose: () => setOpenMenu(null),
        }),
    };
}


function handleStatusKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
        return;

    const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([role^=menuitem])")];
    const index = controls.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0)
        return;

    event.preventDefault();
    controls[(index + (event.key === "ArrowRight" ? 1 : controls.length - 1)) % controls.length]?.focus();
}

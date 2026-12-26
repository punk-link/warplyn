import { useEffect, useId, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { ChevronDownIcon, CopyIcon, SuccessIcon } from "../../../ui/icons.js";
import { handleStatusMenuKeyDown, openStatusMenu } from "./ArticleStatusBarMenu.js";


const copyMessages = { idle: "articleHeader.copy", copied: "articleHeader.copied", failed: "articleHeader.copyFailed" } as const;


export function CopyStatusControl(
    {
        copyMarkdown,
        copyPlainText,
        open,
        onToggle,
        onOpen,
        onClose,
    }: {
        copyMarkdown: () => Promise<boolean>;
        copyPlainText: () => Promise<boolean>;
        open: boolean;
        onToggle: () => void;
        onOpen: () => void;
        onClose: () => void;
    }
) {
    const intl = useIntl();
    const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
    const copyTimer = useRef<ReturnType<typeof setTimeout>>();
    const trigger = useRef<HTMLButtonElement>(null);
    const menuId = useId();
    const menuLabel = intl.formatMessage({ id: "articleHeader.copyOptions" });

    useEffect(() => () => clearTimeout(copyTimer.current), []);


    function copy(copyText: () => Promise<boolean>) {
        void copyText().then(
            (copied) => {
                setCopyStatus(copied ? "copied" : "failed");
                onClose();
                trigger.current?.focus();
                clearTimeout(copyTimer.current);
                copyTimer.current = setTimeout(() => setCopyStatus("idle"), 1200);
            }
        );
    }


    return <div className={"relative flex items-center rounded-control text-muted transition-colors " +
        "hover:bg-brand-soft hover:text-brand focus-within:bg-brand-soft focus-within:text-brand"}>
        <CopyFeedbackButton copyStatus={copyStatus} copyMarkdown={copyMarkdown} copy={copy} />
        <button
            ref={trigger}
            className={("relative grid size-6 place-items-center rounded-control text-inherit " +
            "focus-visible:outline focus-visible:outline-brand")}
            type="button"
            aria-label={menuLabel}
            aria-controls={open ? menuId : undefined}
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={onToggle}
            onKeyDown={(event) => {
                if (event.key === "Escape")
                    onClose();

                openStatusMenu(event, onOpen, menuId);
            }}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-1 left-0 border-l border-border-strong" />
            <ChevronDownIcon className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
            <CopyOptionsMenu
                menuId={menuId}
                menuLabel={menuLabel}
                copyMarkdown={copyMarkdown}
                copyPlainText={copyPlainText}
                copy={copy}
                dismissAndFocus={() => {
                    onClose();
                    trigger.current?.focus();
                }} />
        )}
    </div>;
}


function CopyOptionsMenu(
    {
        menuId,
        menuLabel,
        copyMarkdown,
        copyPlainText,
        copy,
        dismissAndFocus,
    }: Pick<Parameters<typeof CopyStatusControl>[0], "copyMarkdown" | "copyPlainText"> & {
        menuId: string;
        menuLabel: string;
        copy: (action: () => Promise<boolean>) => void;
        dismissAndFocus: () => void;
    }
) {
    const intl = useIntl();

    return <div
        id={menuId}
        className="absolute bottom-6 right-0 z-10 w-40 rounded-control border border-border bg-surface-raised p-1 shadow-raised"
        role="menu"
        aria-label={menuLabel}
        onKeyDown={(event) => handleStatusMenuKeyDown(
            event,
            dismissAndFocus
        )}>
        <button
            className="flex min-h-9 w-full items-center rounded-control px-2 text-left text-xs text-ink hover:bg-brand-soft focus:outline-none"
            type="button"
            role="menuitem"
            onClick={() => copy(copyMarkdown)}>{intl.formatMessage({ id: "articleHeader.copyMarkdown" })}
        </button>
        <button
            className="flex min-h-9 w-full items-center rounded-control px-2 text-left text-xs text-ink hover:bg-brand-soft focus:outline-none"
            type="button"
            role="menuitem"
            onClick={() => copy(copyPlainText)}>{intl.formatMessage({ id: "articleHeader.copyPlainText" })}
        </button>
    </div>;
}


function CopyFeedbackButton(
    {
        copyStatus,
        copyMarkdown,
        copy,
    }: {
        copyStatus: keyof typeof copyMessages;
        copyMarkdown: () => Promise<boolean>;
        copy: (action: () => Promise<boolean>) => void;
    }
) {
    const intl = useIntl();

    return <button
        className={"inline-flex h-6 items-center gap-1 rounded-control px-1.5 " +
                (copyStatus === "failed" ? "text-danger" : "text-inherit")}
        type="button"
        aria-live="polite"
        onClick={() => copy(copyMarkdown)}>
        {copyStatus === "copied" ? <SuccessIcon className="size-3 motion-safe:animate-pulse" /> : <CopyIcon className="size-3" />}
        <span>{intl.formatMessage({ id: copyMessages[copyStatus] })}</span>
    </button>;
}

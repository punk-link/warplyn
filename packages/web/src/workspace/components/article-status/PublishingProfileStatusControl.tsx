import {
    PUBLISH_LIMIT_PROFILE,
    publishLimitProfiles,
    type CustomPublishLimitProfile,
    type PublishLimitProfile,
    type PublishLimitProfileId,
    type PublishingLength,
} from "@skladno/shared";
import { useId, useRef } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { publishingProfileMessageId } from "../../../i18n/publishing.js";
import { ChevronDownIcon, StatusIcon } from "../../../ui/icons.js";
import { handleStatusMenuKeyDown, openStatusMenu } from "./ArticleStatusBarMenu.js";


export function PublishingProfileStatusControl(
    {
        length,
        profile,
        customProfiles,
        setProfile,
        open,
        onToggle,
        onOpen,
        onClose,
    }: {
        length: PublishingLength;
        profile: PublishLimitProfile;
        customProfiles: readonly CustomPublishLimitProfile[];
        setProfile: (id: PublishLimitProfileId) => Promise<void>;
        open: boolean;
        onToggle: () => void;
        onOpen: () => void;
        onClose: () => void;
    }
) {
    const intl = useIntl();
    const trigger = useRef<HTMLButtonElement>(null);
    const menuId = useId();
    const tone = publishingTone(length);
    const toneClasses = { error: "font-semibold text-danger", warning: "font-semibold text-warning", info: "text-muted" };


    async function selectProfile(profileId: PublishLimitProfileId) {
        await setProfile(profileId);
        onClose();
        trigger.current?.focus();
    }


    return <div className="relative ml-auto">
        <button
            ref={trigger}
            className={[
                "inline-flex h-6 items-center gap-1 rounded-control px-1.5 hover:bg-brand-soft ",
                "hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ",
                toneClasses[tone],
            ].join("")}
            type="button"
            aria-controls={open ? menuId : undefined}
            aria-expanded={open}
            aria-haspopup="menu"
            aria-label={publishingCountLabel(length, profile, intl)}
            title={publishingTitle(length, intl)}
            onClick={onToggle}
            onKeyDown={(event) => {
                if (event.key === "Escape")
                    onClose();

                openStatusMenu(event, onOpen, menuId);
            }}>
            {tone !== "info" && <StatusIcon tone={tone} className="size-3 shrink-0" />}
            <span>{publishingCountText(length, profile, intl)}</span>
            <ChevronDownIcon className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
            <PublishingProfileMenu
                menuId={menuId}
                profile={profile}
                customProfiles={customProfiles}
                selectProfile={selectProfile}
                dismissAndFocus={() => {
                    onClose();
                    trigger.current?.focus();
                }} />
        )}
    </div>;
}


function publishingCountLabel(length: PublishingLength, profile: PublishLimitProfile, intl: IntlShape): string {
    return intl.formatMessage(
        { id: "status.characterCount.ariaLabel" },
        { characterCount: intl.formatNumber(length.count), characterLimit: intl.formatNumber(profile.characterLimit ?? 0) }
    );
}


function publishingCountText(length: PublishingLength, profile: PublishLimitProfile, intl: IntlShape): string {
    if (profile.characterLimit === undefined)
        return intl.formatMessage({ id: "publishing.characterCount" }, { count: intl.formatNumber(length.count) });

    return intl.formatMessage(
        { id: "status.characterCount" },
        { characterCount: intl.formatNumber(length.count), characterLimit: intl.formatNumber(profile.characterLimit) }
    );
}


function publishingTone(length: PublishingLength): "error" | "warning" | "info" {
    if (length.state === "over-limit")
        return "error";

    return length.state === "near-limit" ? "warning" : "info";
}


function publishingTitle(length: PublishingLength, intl: IntlShape): string | undefined {
    if (length.remaining === undefined)
        return undefined;

    if (length.state === "over-limit")
        return intl.formatMessage({ id: "publishing.charactersOverGuidance" }, { count: intl.formatNumber(Math.abs(length.remaining)) });

    return intl.formatMessage({ id: "publishing.charactersRemaining" }, { count: intl.formatNumber(length.remaining) });
}


function PublishingProfileMenu(
    {
        menuId,
        profile,
        customProfiles,
        selectProfile,
        dismissAndFocus,
    }: Pick<Parameters<typeof PublishingProfileStatusControl>[0], "profile" | "customProfiles"> & {
        menuId: string;
        selectProfile: (id: PublishLimitProfileId) => Promise<void>;
        dismissAndFocus: () => void;
    }
) {
    const intl = useIntl();
    const profileOptions = [...publishLimitProfiles, ...customProfiles];

    return <div
        id={menuId}
        className="absolute bottom-6 right-0 z-10 w-56 rounded-control border border-border bg-surface-raised p-1 shadow-raised"
        role="menu"
        aria-label={intl.formatMessage({ id: "status.characterLimitPresets" })}
        onKeyDown={(event) => handleStatusMenuKeyDown(
            event,
            dismissAndFocus
        )}>
        {profileOptions.map(
            (preset) => (
                <button
                    key={preset.id}
                    className={("flex min-h-9 w-full items-center justify-between rounded-control px-2 py-1 text-left text-xs " +
                            "text-ink hover:bg-brand-soft focus:outline-none")}
                    type="button"
                    role="menuitemradio"
                    aria-checked={preset.id === profile.id}
                    onClick={() => void selectProfile(preset.id)}>
                    <span>
                        {publishingPresetName(preset, intl)}
                    </span>
                    {preset.characterLimit !== undefined && <span className="text-muted">{intl.formatNumber(preset.characterLimit)}</span>}
                </button>
            )
        )}
    </div>;
}


function publishingPresetName(preset: PublishLimitProfile | CustomPublishLimitProfile, intl: IntlShape): string {
    if ("name" in preset)
        return preset.name;

    if (preset.id === PUBLISH_LIMIT_PROFILE.NO_RESTRICTIONS)
        return intl.formatMessage({ id: "publishing.noRestrictions" });

    return intl.formatMessage({ id: publishingProfileMessageId(preset.id) });
}

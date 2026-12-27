import type { KeyBindingOverrides } from "@skladno/shared";
import type { KeyboardEvent, ReactNode } from "react";
import { useIntl } from "react-intl";
import { getShortcutHint } from "../../key-bindings/shortcut-hint.js";
import { Tab, TabList } from "../../ui/primitives.js";
import { workspaceViewDefinitions, type WorkspaceView } from "../workspace-views.js";
import type { WorkspaceTabBadgeDescriptor } from "./contracts/workspace-tab-badge-descriptor.js";


export function WorkspaceTabBar(
    { view, setView, badges = {}, shortcutOverrides = {}, action }: {
        view: WorkspaceView;
        setView: (view: WorkspaceView) => void;
        badges?: Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>>;
        shortcutOverrides?: KeyBindingOverrides;
        action?: ReactNode;
    }
) {
    const intl = useIntl();


    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]");
        let next: number;

        if (event.key === "ArrowRight")
            next = (index + 1) % workspaceViewDefinitions.length;
        else if (event.key === "ArrowLeft")
            next = (index + workspaceViewDefinitions.length - 1) % workspaceViewDefinitions.length;
        else if (event.key === "Home")
            next = 0;
        else if (event.key === "End")
            next = workspaceViewDefinitions.length - 1;
        else
            return;

        event.preventDefault();
        setView(workspaceViewDefinitions[next]!.id);
        tabs?.[next]?.focus();
    }


    return <div className="flex flex-wrap items-center justify-between bg-editor-surface">
        <TabList
            data-focus-area="workspace-views"
            data-focus-area-native-tab
            className="min-h-10 !border-b-0 bg-editor-surface px-3"
            aria-label={intl.formatMessage({ id: "workspace.tabs.ariaLabel" })}>
            {workspaceViewDefinitions.map(
                (item, index) => {
                    const badge = badges[item.id];
                    const label = intl.formatMessage({ id: item.label });
                    const accessibleName = badge ? `${label}: ${badge.accessibleLabel}` : label;
                    const badgeClasses = {
                        error: "border-danger bg-danger-soft text-danger",
                        warning: "border-warning bg-warning-soft text-warning",
                        default: "border-border-strong bg-surface text-ink"
                    };
                    const dotClasses = { warning: "bg-warning/70", error: "bg-danger", default: "bg-brand" };
                    const badgeClassName = badgeClasses[badge?.tone ?? "default"];
                    let indicatorClassName = `ml-1.5 inline-flex rounded-control border px-1.5 py-0.5 text-micro font-semibold ${badgeClassName}`;
                    if (badge?.display === "dot")
                        indicatorClassName = `ml-1.5 inline-block size-1.5 rounded-full ${dotClasses[badge.tone]}`;

                    return <Tab
                        key={item.id}
                        className="inline-flex items-center"
                        id={`workspace-tab-${item.id}`}
                        aria-controls={`workspace-panel-${item.id}`}
                        aria-label={accessibleName}
                        data-focus-area-entry={view === item.id || undefined}
                        selected={view === item.id}
                        tabIndex={view === item.id ? 0 : -1}
                        title={getShortcutHint(accessibleName, item.command, shortcutOverrides)}
                        onClick={() => setView(item.id)}
                        onKeyDown={(event) => handleKeyDown(event, index)}>
                        {label}
                        {badge && (
                            <span
                                aria-hidden="true"
                                className={indicatorClassName}
                                title={badge.accessibleLabel}>
                                {badge.display !== "dot" && badge.label}
                            </span>
                        )}
                    </Tab>;
                }
            )}
        </TabList>
        {action}
    </div>;
}


export type { WorkspaceTabBadgeDescriptor } from "./contracts/workspace-tab-badge-descriptor.js";

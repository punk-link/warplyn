import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "../../../src/i18n/messages.js";
import { getMessage } from "../../i18n/test-message.js";
import { WorkspaceTabBar } from "../../../src/workspace/components/WorkspaceTabBar.js";
import { workspaceViewDefinitions } from "../../../src/workspace/workspace-views.js";

// Product scenario: workspace.navigation.keyboard-tabs

describe(
    "WorkspaceTabBar",
    () => {
        afterEach(cleanup);

        it(
            "exposes badge conditions in tab names without changing tab semantics",
            async () => {
                const setView = vi.fn();
                const user = userEvent.setup();

                render(
                    <IntlProvider locale="en" messages={messages}>
                        <WorkspaceTabBar view="write" setView={setView} badges={{
                            proposal: { label: "Review", accessibleLabel: "Review", tone: "default" },
                            "fact-check": { label: "2", accessibleLabel: "2 findings", tone: "default" },
                            translations: { label: "Out of date", accessibleLabel: "Out of date", tone: "warning", display: "dot" },
                        }} />
                    </IntlProvider>
                );

                const write = screen.getByRole("tab", { name: getMessage("workspace.tabs.write") });
                const factCheck = screen.getByRole("tab", { name: `${getMessage("workspace.tabs.factCheck")}: 2 findings` });
                const translations = screen.getByRole("tab", { name: `${getMessage("workspace.tabs.translations")}: Out of date` });

                expect(write.getAttribute("aria-selected")).toBe("true");
                const proposalTabName = /Proposals/;
                expect(screen.queryByRole("tab", { name: proposalTabName })).toBeNull();
                expect(factCheck.textContent).toContain("2");
                expect(translations.textContent).not.toContain("Out of date");
                expect(translations.querySelector(".bg-warning.motion-safe\\:animate-pulse")).toBeNull();
                const staleIndicator = translations.querySelector('[aria-hidden="true"]');
                expect(staleIndicator?.classList.contains("bg-warning/70")).toBe(true);
                expect(screen.getByRole("tab", { name: getMessage("workspace.tabs.revisions") }).textContent).toBe(getMessage("workspace.tabs.revisions"));

                write.focus();
                await user.keyboard("{End}");

                expect(setView).toHaveBeenCalledWith("translations");
                expect(document.activeElement).toBe(translations);
            }
        );


        it(
            "keeps stable tab-panel relationships and roving keyboard selection for every Workspace View",
            async () => {
                const setView = vi.fn();
                const user = userEvent.setup();

                render(
                    <IntlProvider locale="en" messages={messages}>
                        <WorkspaceTabBar view="fact-check" setView={setView} badges={{
                            proposal: { label: "Out of date", accessibleLabel: "Out of date", tone: "warning", display: "dot" },
                            "fact-check": { label: "1", accessibleLabel: "1 finding", tone: "default" },
                            translations: { label: "Ready", accessibleLabel: "Ready", tone: "default" },
                        }} />
                    </IntlProvider>
                );

                const tabs = screen.getAllByRole("tab");
                const expectedViews = workspaceViewDefinitions.map(({ id }) => id);

                expect(tabs).toHaveLength(expectedViews.length);
                for (const [index, id] of expectedViews.entries()) {
                    expect(tabs[index]!.id).toBe(`workspace-tab-${id}`);
                    expect(tabs[index]!.getAttribute("aria-controls")).toBe(`workspace-panel-${id}`);
                    expect(tabs[index]!.getAttribute("aria-selected")).toBe(index === 2 ? "true" : "false");
                    expect(tabs[index]!.getAttribute("tabindex")).toBe(index === 2 ? "0" : "-1");
                }

                const factCheck = screen.getByRole("tab", { name: `${getMessage("workspace.tabs.factCheck")}: 1 finding` });
                factCheck.focus();
                await user.keyboard("{ArrowRight}");
                expect(setView).toHaveBeenLastCalledWith("translations");
                expect(document.activeElement).toBe(screen.getByRole("tab", { name: `${getMessage("workspace.tabs.translations")}: Ready` }));
                await user.keyboard("{ArrowLeft}");
                expect(setView).toHaveBeenLastCalledWith("fact-check");
                await user.keyboard("{Home}");
                expect(setView).toHaveBeenLastCalledWith("write");
                await user.keyboard("{End}");
                expect(setView).toHaveBeenLastCalledWith("translations");

                expect(screen.getByRole("tab", { name: getMessage("workspace.tabs.revisions") }).textContent).toBe(getMessage("workspace.tabs.revisions"));
                expect(screen.getByRole("tab", { name: `${getMessage("workspace.tabs.translations")}: Ready` }).textContent).toContain("Ready");
            }
        );
    }
);

import { AI_PROVIDER } from "@skladno/shared";
import { useIntl } from "react-intl";
import { StarIcon } from "../../../../ui/icons.js";
import { providerMessages } from "./model-select-presentation.js";
import { ProviderMark } from "./providers/ProviderMark.js";
import type { ModelSelectState } from "./state/hooks/use-model-select-state.js";
import type { ModelVendor } from "./state/contracts/model-vendor.js";


export function ModelVendorTabs(
    {
        tabs,
        selection,
    }: {
        tabs: ModelSelectState["models"]["tabs"];
        selection: ModelSelectState["vendor"];
    }
) {
    const intl = useIntl();
    const { value: vendor, setValue: setVendor } = selection;
    const getVendorLabel = (item: ModelVendor | "favorites") => {
        if (item === "favorites")
            return intl.formatMessage({ id: "settings.favoriteModels" });

        if (item === "other")
            return intl.formatMessage({ id: "settings.modelVendor.other" });

        return intl.formatMessage({ id: providerMessages[item] });
    };

    return (
        <div
            className={
                "flex min-h-0 flex-col items-center gap-1 overflow-x-hidden overflow-y-auto border-r border-border " +
                "[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
                "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"
            }
            role="tablist"
            aria-label={intl.formatMessage({ id: "settings.modelVendorFilters" })}
            aria-orientation="vertical"
        >
            {tabs.map(
                (item) => (
                    <button
                        key={item}
                        type="button"
                        role="tab"
                        title={getVendorLabel(item)}
                        aria-label={getVendorLabel(item)}
                        aria-selected={vendor === item}
                        className={
                            "flex size-9 shrink-0 items-center justify-center rounded-control focus:outline-none " +
                        "focus-visible:ring-2 focus-visible:ring-brand " +
                        (vendor === item
                            ? "bg-brand-soft text-brand"
                            : "text-muted hover:bg-brand-soft hover:text-brand")
                        }
                        onClick={() => setVendor(item)}
                    >
                        {item === "favorites" ? (
                            <StarIcon className="size-4" />
                        ) : (
                            <ProviderMark
                                provider={item === "other" ? AI_PROVIDER.OPENCODE : item}
                                className={item === AI_PROVIDER.OPENAI ? "size-6" : "size-4"}
                            />
                        )}
                    </button>
                )
            )}
        </div>
    );
}

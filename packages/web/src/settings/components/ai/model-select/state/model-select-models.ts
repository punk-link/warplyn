import { AI_PROVIDER, type AvailableAiModel } from "@skladno/shared";
import { getModelLabel, getModelVendor } from "../model-select-presentation.js";
import type { ModelVendor } from "./contracts/model-vendor.js";


export function getModelSelectModels(
    models: AvailableAiModel[],
    value: string,
    favorites: string[],
    placeholder: string,
    query: string,
    vendor: ModelVendor | "favorites",
) {
    const selectedModel = models.find((model) => model.id === value || model.model === value);
    const selectedLabel = getSelectedModelLabel(selectedModel, placeholder);
    const vendorTabs: ModelVendor[] = [
        AI_PROVIDER.OPENAI,
        AI_PROVIDER.ANTHROPIC,
        AI_PROVIDER.GOOGLE,
        AI_PROVIDER.XAI,
        AI_PROVIDER.DEEPSEEK,
        "other",
    ];
    const availableVendors = vendorTabs.filter(
        (item) =>
            models.some((model) => getModelVendor(model.provider) === item),
    );
    const sourceVendor = selectedModel
        ? getModelVendor(selectedModel.provider)
        : (availableVendors[0] ?? AI_PROVIDER.OPENAI);
    const tabs: (ModelVendor | "favorites")[] = ["favorites", ...availableVendors];
    const normalizedQuery = query.toLocaleLowerCase();
    const visibleModels = models.filter(
        (model) => {
            const matchesVendor =
                vendor === "favorites"
                    ? favorites.includes(model.id) || favorites.includes(model.model)
                    : getModelVendor(model.provider) === vendor;
            const matchesQuery = getModelLabel(model.model).toLocaleLowerCase().includes(normalizedQuery);
            return (
                matchesQuery &&
            (normalizedQuery.length > 0 || (vendor === AI_PROVIDER.OPENAI && !selectedModel) || matchesVendor)
            );
        }
    );

    return { selectedModel, selectedLabel, sourceVendor, tabs, visibleModels };
}


function getSelectedModelLabel(model: AvailableAiModel | undefined, placeholder: string): string {
    return model ? getModelLabel(model.model) : placeholder;
}

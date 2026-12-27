import type { AvailableAiModel } from "@skladno/shared";
import { useIntl } from "react-intl";
import { StarIcon } from "../../../../../ui/icons.js";
import { IconButton } from "../../../../../ui/primitives.js";
import { getModelLabel, getModelProvider } from "../model-select-presentation.js";
import { ProviderIcon } from "../providers/ProviderIcon.js";
import type { ModelSelectProps } from "../contracts/model-select-props.js";


export function ModelSelectOption(
    {
        model,
        options,
        close,
    }: {
        model: AvailableAiModel;
        options: Pick<ModelSelectProps, "value" | "favorites" | "onChange" | "onFavoritesChange">;
        close: () => void;
    }
) {
    const { value, favorites, onChange, onFavoritesChange } = options;
    return (
        <div className="flex items-center gap-1">
            <button
                type="button"
                role="option"
                aria-selected={model.id === value || model.model === value}
                className={
                    "flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-left text-sm " +
                    "hover:bg-brand-soft focus:outline-none " +
                    "focus-visible:ring-2 focus-visible:ring-brand"
                }
                onClick={() => {
                    onChange(model.id);
                    close();
                }}
            >
                <ProviderIcon provider={getModelProvider(model.model, model.provider)} viaProvider={model.provider} />
                <span className="truncate">{getModelLabel(model.model)}</span>
            </button>
            <ModelFavoriteButton model={model} favorites={favorites} onFavoritesChange={onFavoritesChange} />
        </div>
    );
}


function ModelFavoriteButton(
    {
        model,
        favorites,
        onFavoritesChange,
    }: {
        model: AvailableAiModel;
        favorites: string[];
        onFavoritesChange: (favorites: string[]) => void;
    }
) {
    const intl = useIntl();
    return (
        <IconButton
            label={intl.formatMessage(
                {
                    id:
                        favorites.includes(model.id) || favorites.includes(model.model)
                            ? "settings.removeFavoriteModel"
                            : "settings.addFavoriteModel",
                },
                { model: getModelLabel(model.model) },
            )}
            aria-pressed={favorites.includes(model.id) || favorites.includes(model.model)}
            className={favorites.includes(model.id) || favorites.includes(model.model) ? "text-brand" : undefined}
            onClick={() =>
                onFavoritesChange(
                    favorites.includes(model.id) || favorites.includes(model.model)
                        ? favorites.filter((favorite) => favorite !== model.id && favorite !== model.model)
                        : [...favorites, model.id],
                )
            }
        >
            <StarIcon
                className={
                    favorites.includes(model.id) || favorites.includes(model.model) ? "size-4 fill-current" : "size-4"
                }
            />
        </IconButton>
    );
}

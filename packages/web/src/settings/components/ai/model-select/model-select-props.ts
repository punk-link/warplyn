import type { AvailableAiModel } from "@skladno/shared";


export interface ModelSelectProps {
    value: string;
    models: AvailableAiModel[];
    favorites: string[];
    placeholder: string;
    allowEmpty?: boolean;
    disabled?: boolean;
    label: string;
    "aria-describedby"?: string;
    onChange: (value: string) => void;
    onFavoritesChange: (favorites: string[]) => void;
}

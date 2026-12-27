import { AI_PROVIDER } from "@skladno/shared";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { ModelVendor } from "../contracts/model-vendor.js";
import type { ModelSelectProps } from "../../contracts/model-select-props.js";
import { getModelSelectModels } from "../model-select-models.js";


export function useModelSelectState(
    {
        models,
        value,
        favorites,
        placeholder,
    }: Pick<ModelSelectProps, "models" | "value" | "favorites" | "placeholder">
) {
    const [query, setQuery] = useState("");
    const [vendor, setVendor] = useState<ModelVendor | "favorites">(AI_PROVIDER.OPENAI);
    const [open, setOpen] = useState(false);
    const [opensUpward, setOpensUpward] = useState(false);
    const select = useRef<HTMLDetailsElement>(null);
    const search = useRef<HTMLInputElement>(null);
    const modelState = getModelSelectModels(models, value, favorites, placeholder, query, vendor);
    const sourceVendor = modelState.sourceVendor;
    const close = () => setOpen(false);
    useEffect(
        () => {
            const closeOnOutsideMouseDown = (event: MouseEvent) => {
                const popup = select.current;
                if (popup?.open && !event.composedPath().includes(popup))
                    setOpen(false);
            };
            document.addEventListener("mousedown", closeOnOutsideMouseDown);
            return () => document.removeEventListener("mousedown", closeOnOutsideMouseDown);
        },
        []
    );
    useEffect(
        () => {
            setVendor((current) => (current === "favorites" ? current : sourceVendor));
        },
        [sourceVendor]
    );
    const toggle = (event: ReactMouseEvent<HTMLElement>) => {
        event.preventDefault();
        setOpensUpward(window.innerHeight - event.currentTarget.getBoundingClientRect().bottom < 272);
        setOpen(!open);
    };

    return {
        models: modelState,
        search: { query, setQuery, ref: search },
        vendor: { value: vendor, setValue: setVendor },
        menu: { open, opensUpward, ref: select, close, toggle },
    };
}


export type ModelSelectState = ReturnType<typeof useModelSelectState>;

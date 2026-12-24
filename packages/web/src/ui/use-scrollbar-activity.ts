import { useEffect, useRef, type UIEvent } from "react";


export function useScrollbarActivity() {
    const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
    const target = useRef<HTMLElement>(undefined);

    useEffect(
        () => () => {
            clearTimeout(timeout.current);
            target.current?.removeAttribute("data-scrolling");
        },
        []
    );

    return (event: UIEvent<HTMLElement>) => {
        const element = event.currentTarget;
        if (target.current !== element)
            target.current?.removeAttribute("data-scrolling");

        target.current = element;
        element.setAttribute("data-scrolling", "true");
        clearTimeout(timeout.current);
        timeout.current = setTimeout(() => element.removeAttribute("data-scrolling"), 800);
    };
}

import { type HTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";


export function Drawer({ children, ...props }: PropsWithChildren<HTMLAttributes<HTMLElement>>) {
    return (
        <aside
            {...props}
            className={joinClassNames("border border-border bg-surface-raised shadow-raised", props.className)}
        >
            {children}
        </aside>
    );
}

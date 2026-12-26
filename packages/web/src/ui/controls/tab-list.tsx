import { type HTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";


export function TabList({ children, ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
    return (
        <div
            {...props}
            className={joinClassNames("flex gap-2 overflow-x-auto border-b border-border", props.className)}
            role="tablist"
        >
            {children}
        </div>
    );
}

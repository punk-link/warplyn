import { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";

type TextActionProps = PropsWithChildren<
    { className?: string } & (
        | { as?: "a"; link: Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel" | "download" | "aria-label" | "onClick"> }
        | { as: "button"; action: Pick<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick" | "disabled" | "aria-label"> }
    )
>;


export function TextAction(props: TextActionProps) {
    const { children, className } = props;
    const classes = joinClassNames(
        "inline-flex min-h-9 items-center text-xs font-semibold text-brand underline underline-offset-2 " +
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        props.as === "button" ? "cursor-pointer" : undefined,
        className,
    );
    if (props.as === "button")
        return <button {...props.action} className={classes}>{children}</button>;

    return <a {...props.link} className={classes}>{children}</a>;
}

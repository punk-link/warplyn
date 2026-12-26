import { forwardRef, type HTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";

export const DisclosureRegion = forwardRef<
    HTMLDivElement,
    PropsWithChildren<
        HTMLAttributes<HTMLDivElement> & {
            expanded: boolean;
            duration?: "150" | "200";
            inertWhenCollapsed?: boolean;
            overflowVisibleWhenExpanded?: boolean;
        }
    >
>(
    function DisclosureRegion(
        {
            expanded,
            children,
            className = "",
            duration = "200",
            inertWhenCollapsed = true,
            overflowVisibleWhenExpanded = false,
            ...props
        },
        ref,
    ) {
        const durationClass = duration === "150" ? "duration-150" : "duration-200";
        const easingClass = duration === "200" ? "ease-out" : "";

        return (
            <div
                ref={ref}
                {...props}
                aria-hidden={!expanded}
                {...((!expanded && inertWhenCollapsed ? { inert: true } : {}) as Record<string, boolean>)}
                className={joinClassNames(
                    `grid transition-[grid-template-rows,opacity] ${durationClass} ${easingClass} motion-reduce:transition-none`,
                    expanded ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
                    className,
                )}
            >
                <div
                    className={`min-h-0 ${overflowVisibleWhenExpanded && expanded ? "overflow-visible" : "overflow-hidden"}`}
                >
                    {children}
                </div>
            </div>
        );
    }
);

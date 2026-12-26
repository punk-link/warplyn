import type { ReactNode, SVGProps } from "react";


export function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children?: ReactNode }) {
    return <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}>{children}
    </svg>;
}


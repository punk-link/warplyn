import type { ReactNode, SVGProps } from "react";
import { Icon } from "./icon.js";


export function FormatIcon({ children, ...props }: SVGProps<SVGSVGElement> & { children?: ReactNode }) {
    return <Icon
        width="16"
        height="16"
        strokeWidth="2"
        {...props}>{children}
    </Icon>;
}


import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function StopIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><rect
        x="7"
        y="7"
        width="10"
        height="10"
        rx="1" />
    </Icon>;
}


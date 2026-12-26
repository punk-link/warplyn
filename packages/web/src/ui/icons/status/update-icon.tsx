import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function UpdateIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /><path d="M20 11 17.7 8.7" /></Icon>;
}


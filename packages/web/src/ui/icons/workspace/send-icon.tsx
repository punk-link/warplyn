import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function SendIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="m21 3-7.5 18-3.75-7.5L3 9l18-6Z" /><path d="M9.75 13.5 14.5 9" /></Icon>;
}


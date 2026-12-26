import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function CloseIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="2" {...props}><path d="m6 6 12 12M18 6 6 18" /></Icon>;
}


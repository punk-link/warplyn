import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function PinIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M9 3h6l-1 7 4 4v2H6v-2l4-4zM12 16v6" /></Icon>;
}


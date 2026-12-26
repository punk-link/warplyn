import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function ChevronDownIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="m6 9 6 6 6-6" /></Icon>;
}


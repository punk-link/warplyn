import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function SearchIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><circle cx="11" cy="11" r="5.5" /><path d="m15.25 15.25 4 4" /></Icon>;
}


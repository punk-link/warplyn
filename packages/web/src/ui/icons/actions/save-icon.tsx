import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function SaveIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M4.5 3.5h13l2 2v15h-15z" /><path d="M8 3.5v6h7v-6M8 20.5v-7h8v7" /></Icon>;
}


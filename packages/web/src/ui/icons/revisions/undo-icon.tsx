import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function UndoIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="m9 14-5-5 5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-1" /></Icon>;
}


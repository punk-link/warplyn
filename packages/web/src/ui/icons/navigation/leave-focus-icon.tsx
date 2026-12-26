import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function LeaveFocusIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M9 3v5H4M15 3v5h5M4 16h5v5M20 16h-5v5" /></Icon>;
}


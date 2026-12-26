import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function MoreActionsIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="2" {...props}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></Icon>;
}


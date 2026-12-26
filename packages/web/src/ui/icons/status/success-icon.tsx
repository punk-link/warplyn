import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function SuccessIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="2" {...props}><path d="m5 12 4 4L19 6" /></Icon>;
}


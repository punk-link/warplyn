import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="m9 18 6-6-6-6" /></Icon>;
}


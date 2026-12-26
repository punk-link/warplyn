import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function ArrowLeftIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M19 12H5M12 19l-7-7 7-7" /></Icon>;
}


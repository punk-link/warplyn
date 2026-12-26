import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function WarningIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="2" {...props}><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v5M12 17h.01" /></Icon>;
}


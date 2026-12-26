import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function InfoIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="2" {...props}><circle cx="12" cy="12" r="9" /><path d="M12 10v6M12 7h.01" /></Icon>;
}


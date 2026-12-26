import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function UserIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><circle cx="12" cy="8" r="3" /><path d="M5.5 20c.6-3.3 3.1-5 6.5-5s5.9 1.7 6.5 5" /></Icon>;
}


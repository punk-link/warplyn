import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function ArticleIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M6.5 3.5h7l4 4v13h-11z" /><path d="M13.5 3.5v4h4M8.5 12h7M8.5 15.5h7" /></Icon>;
}


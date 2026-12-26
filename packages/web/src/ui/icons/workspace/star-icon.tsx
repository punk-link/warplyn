import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function StarIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="m12 3.5 2.6 5.25 5.8.85-4.2 4.1.99 5.8L12 16.77 6.81 19.5l.99-5.8-4.2-4.1 5.8-.85z" /></Icon>;
}


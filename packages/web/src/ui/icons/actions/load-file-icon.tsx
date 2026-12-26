import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function LoadFileIcon(props: SVGProps<SVGSVGElement>) {
    return <Icon strokeWidth="1.8" {...props}><path d="M5 3h9l5 5v13H5zM14 3v5h5M12 17v-7m-3 3 3-3 3 3" /></Icon>;
}


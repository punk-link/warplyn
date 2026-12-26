import type { SVGProps } from "react";
import { Icon } from "../icon.js";


export function SettingsIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <Icon strokeWidth="1.8" {...props}>
            <circle cx="12" cy="12" r="3.25" />
            <path
                d={
                    "M12 2.75v2.5M12 18.75v2.5M21.25 12h-2.5M5.25 12h-2.5M18.54 5.46l-1.77 1.77M7.23 16.77l-1.77 1.77M18." +
                    "54 18.54l-1.77-1.77M7.23 7.23 5.46 5.46"
                }
            />
        </Icon>
    );
}

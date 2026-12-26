import type { SVGProps } from "react";
import type { Tone } from "../../primitives.js";
import { SuccessIcon } from "./success-icon.js";
import { InfoIcon } from "./info-icon.js";
import { WarningIcon } from "./warning-icon.js";


export function StatusIcon({ tone, ...props }: SVGProps<SVGSVGElement> & { tone: Tone }) {
    if (tone === "success")
        return <SuccessIcon {...props} />;

    if (tone === "info")
        return <InfoIcon {...props} />;

    return <WarningIcon {...props} />;
}


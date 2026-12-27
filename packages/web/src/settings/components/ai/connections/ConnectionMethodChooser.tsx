import { useIntl } from "react-intl";
import { Button } from "../../../../ui/primitives.js";
import type { ConnectionMethod } from "./contracts/connection-method.js";


export function ConnectionMethodChooser(
    {
        value,
        select,
    }: {
        value: ConnectionMethod | undefined;
        select: (method: ConnectionMethod) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="mt-5">
            <h3 className="text-sm font-semibold">{intl.formatMessage({ id: "settings.chooseConnectionMethod" })}</h3>
            <p className="mt-1 text-sm leading-5 text-muted">
                {intl.formatMessage({ id: "settings.chooseConnectionMethodHint" })}
            </p>
            <div
                className="mt-3 flex flex-wrap gap-2"
                role="group"
                aria-label={intl.formatMessage({ id: "settings.chooseConnectionMethod" })}
            >
                <Button
                    variant={value === "managed" ? "secondary" : "quiet"}
                    aria-pressed={value === "managed"}
                    onClick={() => select("managed")}
                >
                    {intl.formatMessage({ id: "settings.apiKey" })}
                </Button>
                <Button
                    variant={value === "environment-variable" ? "secondary" : "quiet"}
                    aria-pressed={value === "environment-variable"}
                    onClick={() => select("environment-variable")}
                >
                    {intl.formatMessage({ id: "settings.environmentVariable" })}
                </Button>
            </div>
        </div>
    );
}

import type { DesktopUpdateClient, DesktopUpdateState } from "@skladno/shared";
import type { IntlShape } from "react-intl";
import { Button, TextAction } from "../../../../ui/primitives.js";


export function UpdateActions(
    {
        client,
        state,
        status,
        details,
        onState,
        intl,
    }: {
        client: DesktopUpdateClient;
        state: DesktopUpdateState;
        status: string;
        details: boolean;
        onState: (state: DesktopUpdateState) => void;
        intl: IntlShape;
    }
) {
    const canCheckNow =
        state.kind !== "unsupported" && state.networkAccess && state.kind !== "failed" && state.kind !== "downloading";

    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <UpdateInstallationActions
                client={client}
                state={state}
                status={status}
                onState={onState}
                intl={intl} />


            {state.kind === "failed" && (
                <Button variant="secondary" onClick={() => void client.checkNow().then(onState)}>
                    {intl.formatMessage({ id: "settings.retry" })}
                </Button>
            )}
            {canCheckNow && (
                <Button
                    variant="secondary"
                    disabled={state.kind === "checking"}
                    onClick={() => void client.checkNow().then(onState)}
                >
                    {intl.formatMessage({ id: "settings.checkNow" })}
                </Button>
            )}
            {details && (
                <Button variant="quiet" onClick={() => void client.openReleaseNotes()}>
                    {intl.formatMessage({ id: "settings.viewReleaseNotes" })}
                </Button>
            )}
            {state.recoveryAvailable && (
                <UpdateRecoveryAction client={client} intl={intl} />
            )}
        </div>
    );
}


function UpdateInstallationActions(
    {
        client,
        state,
        status,
        onState,
        intl,
    }: Pick<Parameters<typeof UpdateActions>[0], "client" | "state" | "status" | "onState" | "intl">
) {
    return <>
        {state.kind === "available" && state.downloadable && (
            <Button onClick={() => void client.download().then(onState)}>
                {intl.formatMessage({ id: "settings.downloadUpdate" })}
            </Button>
        )}
        {state.kind === "downloading" && (
            <Button disabled aria-busy="true" className="!cursor-progress">
                {status}
            </Button>
        )}
        {state.kind === "ready" && (
            <Button onClick={() => void client.restartAndUpdate()}>
                {intl.formatMessage({ id: "settings.restartAndUpdate" })}
            </Button>
        )}
    </>;
}


function UpdateRecoveryAction({ client, intl }: Pick<Parameters<typeof UpdateActions>[0], "client" | "intl">) {

    return <TextAction
        as="button"
        className="col-span-2 justify-self-start sm:col-span-4"
        action={{ type: "button", onClick: () => void client.openRecoveryGuide() }}
    >
        {intl.formatMessage({ id: "settings.updateRecovery" })}
    </TextAction>;
}

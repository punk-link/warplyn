import { BackupAutomationSettings } from "./BackupAutomationSettings.js";
import type { BackupPolicy, EditorialWorkspaceClient } from "@skladno/shared";
import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Button, Select } from "../../../ui/primitives.js";

import {
    chooseBackupFolder,
    getSelectedBackupFolderName,
    getWebBackupErrorMessageId,
    listWebBackups,
    restoreWebBackup,
    saveWebBackup,
} from "../../recovery/backups/web-backups.js";
import { SettingRow, SettingsGroup } from "../SettingRow.js";


export function DataBackupsSettingsSection(
    {
        client,
        backupPolicy,
        save,
    }: {
        client: EditorialWorkspaceClient;
        backupPolicy: BackupPolicy;
        save: (next: BackupPolicy) => Promise<void>;
    }
) {
    const intl = useIntl();
    const desktop = window.skladnoDesktop;
    const [folderName, setFolderName] = useState<string>();
    const [restoreNames, setRestoreNames] = useState<string[]>([]);

    useEffect(
        () => {
            if (desktop)
                void desktop.getLocations().then((locations) => setFolderName(locations.backupDirectory), () => undefined);
            else
                void getSelectedBackupFolderName().then(
                    (name) => {
                        setFolderName(name);
                        if (name)
                            void listWebBackups().then(setRestoreNames, () => undefined);
                    },
                    () => undefined
                );
        },
        [desktop]
    );

    return <>
        <SettingsGroup label={intl.formatMessage({ id: "settings.backupStorage" })}>
            <BackupFolderSetting
                desktop={desktop}
                folderName={folderName}
                setFolderName={setFolderName}
                setRestoreNames={setRestoreNames} />
            <CreateBackupSetting
                client={client}
                backupPolicy={backupPolicy}
                desktop={desktop}
                folderName={folderName} />
            <RestoreBackupSetting
                client={client}
                desktop={desktop}
                folderName={folderName}
                restoreNames={restoreNames} />
        </SettingsGroup>
        <BackupAutomationSettings backupPolicy={backupPolicy} save={save} />
        {desktop && (
            <DeleteLocalDataSetting desktop={desktop} />
        )}
    </>;
}


function CreateBackupSetting(
    {
        client,
        backupPolicy,
        desktop,
        folderName,
    }: {
        client: EditorialWorkspaceClient;
        backupPolicy: BackupPolicy;
        desktop: Window["skladnoDesktop"];
        folderName?: string;
    }
) {
    const intl = useIntl();
    const [creating, setCreating] = useState(false);
    const [backupStatus, setBackupStatus] = useState<string>();

    return <SettingRow
        headingLevel={3}
        label={intl.formatMessage({ id: "settings.createBackup" })}
        hint={intl.formatMessage({ id: "settings.createBackupHint" })}
        status={backupStatus ?? (creating ? intl.formatMessage({ id: "settings.backupCreating" }) : undefined)}>
        <Button disabled={!folderName} state={creating ? "loading" : "default"} onClick={() => {
            setCreating(true);
            const punctuationPattern = /[\\/]/;
            void (
                desktop
                    ? desktop.createNativeBackup().then((backup) => backup.path.split(punctuationPattern).at(-1) ?? backup.path)
                    : saveWebBackup(client, "manual", backupPolicy)
            )
                .then(
                    (name) => setBackupStatus(intl.formatMessage({ id: "settings.backupCreated" }, { name })),
                    (error) =>
                        setBackupStatus(intl.formatMessage({ id: getWebBackupErrorMessageId(error, "settings.backupCreateFailed") })),
                )
                .finally(() => setCreating(false));
        }}>{intl.formatMessage({ id: "settings.createBackup" })}
        </Button>
    </SettingRow>;
}


function BackupFolderSetting(
    {
        desktop,
        folderName,
        setFolderName,
        setRestoreNames,
    }: {
        desktop: Window["skladnoDesktop"];
        folderName?: string;
        setFolderName: (name: string | undefined) => void;
        setRestoreNames: (names: string[]) => void;
    }
) {
    const intl = useIntl();
    const [folderStatus, setFolderStatus] = useState<string>();

    return <SettingRow
        headingLevel={3}
        label={intl.formatMessage({ id: "settings.backupFolder" })}
        hint={intl.formatMessage({ id: "settings.backupFolderHint" })}
        status={folderStatus ?? (folderName ? intl.formatMessage({ id: "settings.backupFolderSelected" }, { folderName }) : undefined)}
    >
        <div className="flex gap-2">
            <Button
                variant="secondary"
                onClick={() =>
                    void (desktop ? desktop.chooseBackupDirectory() : chooseBackupFolder()).then(
                        (name) => {
                            setFolderName(name);
                            setFolderStatus(intl.formatMessage({ id: "settings.backupFolderSelected" }, { folderName: name }));
                            if (!desktop)
                                void listWebBackups().then(setRestoreNames, () => undefined);
                        },
                        (error) =>
                            setFolderStatus(
                                intl.formatMessage({ id: getWebBackupErrorMessageId(error, "settings.backupFolderFailed") }),
                            ),
                    )
                }
            >
                {intl.formatMessage({ id: "settings.chooseBackupFolder" })}
            </Button>
            {desktop && folderName && (
                <Button variant="quiet" onClick={() => void desktop.revealBackupDirectory()}>
                    {intl.formatMessage({ id: "settings.revealBackupFolder" })}
                </Button>
            )}
        </div>
    </SettingRow>;
}


function RestoreBackupSetting(
    {
        client,
        desktop,
        folderName,
        restoreNames,
    }: {
        client: EditorialWorkspaceClient;
        desktop: Window["skladnoDesktop"];
        folderName?: string;
        restoreNames: string[];
    }
) {
    const intl = useIntl();
    const [restoreStatus, setRestoreStatus] = useState<string>();

    return <SettingRow
        headingLevel={3}
        label={intl.formatMessage({ id: "settings.restoreBackup" })}
        hint={intl.formatMessage({ id: "settings.restoreBackupHint" })}
        status={restoreStatus}>
        {desktop
            ? (
                <Button
                    variant="secondary"
                    disabled={!folderName}
                    onClick={() => void desktop.restoreNativeBackup().catch(
                        () => setRestoreStatus(intl.formatMessage({ id: "settings.restoreBackupFailed" }))
                    )}>
                    {intl.formatMessage({ id: "settings.restoreBackup" })}
                </Button>
            )
            : (
                <WebBackupRestore client={client} restoreNames={restoreNames} setRestoreStatus={setRestoreStatus} />
            )
        }
    </SettingRow>;
}


function DeleteLocalDataSetting({ desktop }: { desktop: NonNullable<Window["skladnoDesktop"]> }) {
    const intl = useIntl();
    const [deleteStatus, setDeleteStatus] = useState<string>();

    return <SettingsGroup label={intl.formatMessage({ id: "settings.deleteData" })}>
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.deleteLocalData" })}
            hint={intl.formatMessage({ id: "settings.deleteLocalDataHint" })}
            status={deleteStatus}>
            <Button
                variant="danger"
                onClick={() => void desktop.deleteLocalData().catch(
                    () => setDeleteStatus(intl.formatMessage({ id: "settings.deleteLocalDataFailed" }))
                )}>
                {intl.formatMessage({ id: "settings.deleteLocalData" })}
            </Button>
        </SettingRow>
    </SettingsGroup>;
}


function WebBackupRestore(
    {
        client,
        restoreNames,
        setRestoreStatus,
    }: {
        client: EditorialWorkspaceClient;
        restoreNames: string[];
        setRestoreStatus: (status: string) => void;
    }
) {
    const intl = useIntl();
    const [restoreName, setRestoreName] = useState<string>();

    return <div>
        <Select
            aria-label={intl.formatMessage({ id: "settings.restoreBackup" })}
            value={restoreName ?? ""}
            onChange={(event) => setRestoreName(event.target.value)}
            disabled={restoreNames.length === 0}>
            <option value="">{intl.formatMessage({ id: "settings.chooseBackup" })}</option>
            {restoreNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
        <Button
            className="mt-3 w-fit"
            variant="secondary"
            disabled={!restoreName}
            onClick={() => {
                if (!restoreName || !window.confirm(intl.formatMessage({ id: "settings.restoreBackupConfirm" }, { name: restoreName })))
                    return;

                void restoreWebBackup(client, restoreName).then(
                    () => window.location.reload(),
                    (error) => setRestoreStatus(
                        intl.formatMessage({ id: getWebBackupErrorMessageId(error, "settings.restoreBackupFailed") })
                    )
                );
            }}>{intl.formatMessage({ id: "settings.restoreBackup" })}
        </Button>
    </div>;
}

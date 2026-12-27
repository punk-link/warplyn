import { defaultModelExecutionPolicySettings } from "@skladno/shared";
import { AiConnectionsSection } from "./AiConnectionsSection.js";
import { AiModelsSection } from "./AiModelsSection.js";
import type { AiSettingsSectionProps } from "./contracts/AiSettingsTypes.js";
import { ModelExecutionPolicySettings } from "./ModelExecutionPolicySettings.js";


export function AiSettingsSection(props: AiSettingsSectionProps) {
    const settingsConnections = props.settings.connections.filter((connection): connection is NonNullable<typeof connection> => Boolean(connection));
    const modelExecutionPolicy = props.settings.modelExecutionPolicy ?? defaultModelExecutionPolicySettings;
    return <>
        <AiConnectionsSection {...props} />
        <div className="pt-8">
            <ModelExecutionPolicySettings settings={modelExecutionPolicy} connections={settingsConnections}
                save={props.saveModelExecutionPolicy} />
        </div>
        <div className="pt-8">
            <AiModelsSection data={{ skills: props.skills, preferences: props.preferences, appModel: props.appModel, models: props.models, settingsConnections }} actions={{ onRefreshModels: props.onRefreshModels, savePreferences: props.savePreferences, saveAppModel: props.saveAppModel }} />
        </div>
    </>;
}

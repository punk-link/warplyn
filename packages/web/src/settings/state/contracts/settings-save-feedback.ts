import { useNotifications } from "../../../notifications/NotificationProvider.js";
import type { IntlShape } from "react-intl";
import type { Dispatch, SetStateAction } from "react";


export interface SettingsSaveFeedback {
    intl: IntlShape;
    notify: ReturnType<typeof useNotifications>["notify"];
    notifyError: ReturnType<typeof useNotifications>["notifyError"];
    setStatus: Dispatch<SetStateAction<string>>;
}

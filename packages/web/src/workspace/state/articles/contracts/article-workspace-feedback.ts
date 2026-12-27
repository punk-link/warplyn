import type { IntlShape } from "react-intl";
import type { Notifications } from "../../../../notifications/contracts/notifications.js";


export interface ArticleWorkspaceFeedback {
    intl: IntlShape;
    notify: Notifications["notify"];
    notifyError: Notifications["notifyError"];
}


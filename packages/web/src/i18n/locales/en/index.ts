import { articleMessages } from "./article.js";
import { articleFilesMessages } from "./articleFiles.js";
import { articleHeaderMessages } from "./articleHeader.js";
import { articleWorkspaceMessages } from "./articleWorkspace.js";
import { assistantMessages } from "./assistant.js";
import { draftConflictMessages } from "./draftConflict.js";
import { draftSaveMessages } from "./draftSave.js";
import { editorMessages } from "./editor.js";
import { electronMessages } from "./electron.js";
import { errorsMessages } from "./errors.js";
import { keyBindingsMessages } from "./keyBindings.js";
import { languagesMessages } from "./languages.js";
import { navigationMessages } from "./navigation.js";
import { notesMessages } from "./notes.js";
import { notificationsMessages } from "./notifications.js";
import { operationsMessages } from "./operations.js";
import { previewMessages } from "./preview.js";
import { publishingMessages } from "./publishing.js";
import { quickStartMessages } from "./quickStart.js";
import { revisionsMessages } from "./revisions.js";
import { settingsUpdatesMessages } from "./settings-updates.js";
import { settingsBackupsMessages } from "./settings-backups.js";
import { settingsMessages } from "./settings.js";
import { settingsModelsMessages } from "./settings-models.js";
import { skillsMessages } from "./skills.js";
import { spellingMessages } from "./spelling.js";
import { statusMessages } from "./status.js";
import { styleProfileMessages } from "./styleProfile.js";
import { telemetryMessages } from "./telemetry.js";
import { translationLanguagesMessages } from "./translationLanguages.js";
import { typographyMessages } from "./typography.js";
import { uiMessages } from "./ui.js";
import { viewsMessages } from "./views.js";
import { workspaceMessages } from "./workspace.js";


export const en = {
    "alternatives.action": "Explore alternatives",
    "alternatives.styleGuidance": "Saved guidance also shapes alternative titles, openings, and discussion prompts in chat and the " +
        "dialog. You can write rules for each type, for example: short factual titles, conversational " +
        "openings, and open-ended questions.",
    "alternatives.title": "Titles",
    "alternatives.opening": "Opening paragraph",
    "alternatives.discussion": "Discussion prompt",
    "alternatives.current": "Current title: {title}",
    "alternatives.pending": "Working… You can close this dialog and keep writing.",
    "alternatives.error": "Could not complete this action. Check your App Model settings and try again. Any unsaved edits remain in your Draft.",
    "alternatives.stale": "The Article changed. Generate fresh suggestions before using one.",
    "alternatives.placement.title": "Replaces the current Article title.",
    "alternatives.placement.opening": "Replaces the first paragraph, or is added before an opening heading, list, or code block.",
    "alternatives.placement.discussion": "Adds a discussion question at the end of the Article.",
    "alternatives.empty": "No different suggestions this time. Try generating again.",
    "alternatives.close": "Close",
    "alternatives.again": "Generate again",
    "alternatives.use": "Use selected",
    "alternatives.generate": "Generate suggestions",
    ...articleMessages,
    ...articleFilesMessages,
    ...articleHeaderMessages,
    ...articleWorkspaceMessages,
    ...assistantMessages,
    ...draftConflictMessages,
    ...draftSaveMessages,
    ...editorMessages,
    ...electronMessages,
    ...errorsMessages,
    ...keyBindingsMessages,
    ...languagesMessages,
    ...navigationMessages,
    ...notesMessages,
    ...notificationsMessages,
    ...operationsMessages,
    ...previewMessages,
    ...publishingMessages,
    ...quickStartMessages,
    ...revisionsMessages,
    ...settingsMessages,
    ...settingsModelsMessages,
    ...settingsBackupsMessages,
    ...settingsUpdatesMessages,
    ...skillsMessages,
    ...spellingMessages,
    ...statusMessages,
    ...styleProfileMessages,
    ...telemetryMessages,
    ...translationLanguagesMessages,
    ...typographyMessages,
    ...uiMessages,
    ...viewsMessages,
    ...workspaceMessages,
} satisfies Record<string, string>;

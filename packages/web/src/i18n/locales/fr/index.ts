import type { MessageId } from "../../messages.js";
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


export const fr: Record<MessageId, string> = {
    "alternatives.action": "Explorer des alternatives",
    "alternatives.styleGuidance": "Les consignes enregistrées guident aussi les titres, introductions et questions proposés dans le chat " +
        "et le dialogue. Par exemple : titres courts et factuels, introductions naturelles et questions " +
        "ouvertes.",
    "alternatives.title": "Titres",
    "alternatives.opening": "Premier paragraphe",
    "alternatives.discussion": "Question de discussion",
    "alternatives.current": "Titre actuel : {title}",
    "alternatives.pending": "Traitement… Vous pouvez fermer ce dialogue et continuer à écrire.",
    "alternatives.error": "Échec de l’action. Vérifiez votre modèle d’application et réessayez. Les modifications non enregistrées restent dans le brouillon.",
    "alternatives.stale": "L’Article a changé. Générez de nouvelles suggestions.",
    "alternatives.placement.title": "Remplace le titre actuel de l’Article.",
    "alternatives.placement.opening": "Remplace le premier paragraphe ou précède un titre, une liste ou un bloc de code initial.",
    "alternatives.placement.discussion": "Ajoute une question à la fin de l’Article.",
    "alternatives.empty": "Aucune suggestion différente. Réessayez.",
    "alternatives.close": "Fermer",
    "alternatives.again": "Générer à nouveau",
    "alternatives.use": "Utiliser la sélection",
    "alternatives.generate": "Générer des suggestions",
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
};

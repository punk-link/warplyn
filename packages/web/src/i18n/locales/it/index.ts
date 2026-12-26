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


export const it: Record<MessageId, string> = {
    "alternatives.action": "Esplora alternative",
    "alternatives.styleGuidance": "Le indicazioni salvate guidano anche titoli, aperture e domande nella chat e nella finestra. Puoi " +
        "specificare regole per ogni tipo: titoli brevi e accurati, aperture colloquiali e domande aperte.",
    "alternatives.title": "Titoli",
    "alternatives.opening": "Paragrafo iniziale",
    "alternatives.discussion": "Domanda per la discussione",
    "alternatives.current": "Titolo attuale: {title}",
    "alternatives.pending": "Elaborazione… Puoi chiudere la finestra e continuare a scrivere.",
    "alternatives.error": "Azione non riuscita. Controlla il modello dell’app e riprova. Le modifiche non salvate restano nella bozza.",
    "alternatives.stale": "L’Articolo è cambiato. Genera nuovi suggerimenti.",
    "alternatives.placement.title": "Sostituisce il titolo attuale dell’Articolo.",
    "alternatives.placement.opening": "Sostituisce il primo paragrafo o precede un titolo, un elenco o un blocco di codice iniziale.",
    "alternatives.placement.discussion": "Aggiunge una domanda alla fine dell’Articolo.",
    "alternatives.empty": "Nessun suggerimento diverso. Riprova.",
    "alternatives.close": "Chiudi",
    "alternatives.again": "Genera di nuovo",
    "alternatives.use": "Usa selezione",
    "alternatives.generate": "Genera suggerimenti",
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

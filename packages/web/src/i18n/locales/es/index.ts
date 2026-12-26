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


export const es: Record<MessageId, string> = {
    "alternatives.action": "Explorar alternativas",
    "alternatives.styleGuidance": "Las indicaciones guardadas también se usan para los títulos, comienzos y preguntas del chat y del " +
        "diálogo. Podés indicar reglas por tipo: títulos breves y precisos, comienzos conversacionales y " +
        "preguntas abiertas.",
    "alternatives.title": "Títulos",
    "alternatives.opening": "Párrafo inicial",
    "alternatives.discussion": "Pregunta para debatir",
    "alternatives.current": "Título actual: {title}",
    "alternatives.pending": "Procesando… Podés cerrar este diálogo y seguir escribiendo.",
    "alternatives.error": "No se pudo completar la acción. Revisá tu Modelo de la aplicación y reintentá. Los cambios sin guardar quedan en el Borrador.",
    "alternatives.stale": "El Artículo cambió. Generá nuevas sugerencias.",
    "alternatives.placement.title": "Reemplaza el título actual del Artículo.",
    "alternatives.placement.opening": "Reemplaza el primer párrafo o se añade antes de un encabezado, lista o bloque de código inicial.",
    "alternatives.placement.discussion": "Añade una pregunta para debatir al final del Artículo.",
    "alternatives.empty": "No hay sugerencias diferentes. Intentá generar de nuevo.",
    "alternatives.close": "Cerrar",
    "alternatives.again": "Generar de nuevo",
    "alternatives.use": "Usar selección",
    "alternatives.generate": "Generar sugerencias",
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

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


export const ru: Record<MessageId, string> = {
    "alternatives.action": "Варианты формулировок",
    "alternatives.styleGuidance": "Сохранённые указания действуют и для вариантов заголовков, вступлений и вопросов в чате и диалоге. " +
        "Можно задать правила для каждого типа: короткие точные заголовки, разговорные вступления, открытые " +
        "вопросы.",
    "alternatives.title": "Заголовки",
    "alternatives.opening": "Первый абзац",
    "alternatives.discussion": "Вопрос для обсуждения",
    "alternatives.current": "Текущий заголовок: {title}",
    "alternatives.pending": "Подготовка… Можно закрыть окно и продолжить писать.",
    "alternatives.error": "Не удалось выполнить действие. Проверьте Модель приложения и повторите попытку. Несохранённые изменения остаются в Черновике.",
    "alternatives.stale": "Статья изменилась. Запросите новые варианты.",
    "alternatives.placement.title": "Заменит текущий заголовок Статьи.",
    "alternatives.placement.opening": "Заменит первый абзац. Если в начале заголовок, список или блок кода, вступление добавится перед ним.",
    "alternatives.placement.discussion": "Добавит вопрос для обсуждения в конец Статьи.",
    "alternatives.empty": "Новых вариантов нет. Попробуйте ещё раз.",
    "alternatives.close": "Закрыть",
    "alternatives.again": "Предложить ещё",
    "alternatives.use": "Использовать выбранное",
    "alternatives.generate": "Предложить варианты",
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

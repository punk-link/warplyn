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


export const zhCN: Record<MessageId, string> = {
    "alternatives.action": "探索其他表达",
    "alternatives.styleGuidance": "保存的指导也适用于聊天和对话框中的标题、开头和讨论问题建议。您可以为每种类型制定规则，例如简短准确的标题、自然的开头和开放式问题。",
    "alternatives.title": "标题",
    "alternatives.opening": "开头段落",
    "alternatives.discussion": "讨论问题",
    "alternatives.current": "当前标题：{title}",
    "alternatives.pending": "处理中… 您可以关闭此对话框并继续写作。",
    "alternatives.error": "无法完成操作。请检查应用模型设置后重试。未保存的更改仍保留在草稿中。",
    "alternatives.stale": "文章已更改。请重新生成建议。",
    "alternatives.placement.title": "替换文章的当前标题。",
    "alternatives.placement.opening": "替换第一段。如果开头是标题、列表或代码块，则添加到其前面。",
    "alternatives.placement.discussion": "在文章末尾添加讨论问题。",
    "alternatives.empty": "暂无不同的建议。请重新生成。",
    "alternatives.close": "关闭",
    "alternatives.again": "重新生成",
    "alternatives.use": "使用所选建议",
    "alternatives.generate": "生成建议",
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

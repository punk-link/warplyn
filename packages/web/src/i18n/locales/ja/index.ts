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


export const ja: Record<MessageId, string> = {
    "alternatives.action": "別の表現を検討",
    "alternatives.styleGuidance": "保存した指示は、チャットとダイアログのタイトル、冒頭、議論の問いの候補にも適用されます。種類ごとに、短く事実に即したタイトル、会話調の冒頭、自由に答えられる問いなどを指定できます。",
    "alternatives.title": "タイトル",
    "alternatives.opening": "冒頭の段落",
    "alternatives.discussion": "議論の問い",
    "alternatives.current": "現在のタイトル：{title}",
    "alternatives.pending": "処理中… この画面を閉じて執筆を続けられます。",
    "alternatives.error": "操作を完了できませんでした。アプリモデルの設定を確認して再試行してください。未保存の編集は下書きに残ります。",
    "alternatives.stale": "記事が変更されました。候補を再生成してください。",
    "alternatives.placement.title": "記事の現在のタイトルを置き換えます。",
    "alternatives.placement.opening": "最初の段落を置き換えます。冒頭が見出し、リスト、コードブロックの場合は、その前に追加します。",
    "alternatives.placement.discussion": "記事の末尾に議論の問いを追加します。",
    "alternatives.empty": "異なる候補がありません。再生成してください。",
    "alternatives.close": "閉じる",
    "alternatives.again": "再生成",
    "alternatives.use": "選択した候補を使用",
    "alternatives.generate": "候補を生成",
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

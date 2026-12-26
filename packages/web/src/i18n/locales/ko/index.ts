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


export const ko: Record<MessageId, string> = {
    "alternatives.action": "다른 표현 살펴보기",
    "alternatives.styleGuidance": "저장한 지침은 채팅과 대화 상자의 제목, 도입부, 토론 질문 제안에도 적용됩니다. 짧고 사실적인 제목, 대화체 도입부, 열린 질문처럼 유형별 규칙을 지정할 수 있습니다.",
    "alternatives.title": "제목",
    "alternatives.opening": "첫 문단",
    "alternatives.discussion": "토론 질문",
    "alternatives.current": "현재 제목: {title}",
    "alternatives.pending": "처리 중… 이 창을 닫고 계속 작성할 수 있습니다.",
    "alternatives.error": "작업을 완료하지 못했습니다. 앱 모델 설정을 확인하고 다시 시도하세요. 저장하지 않은 편집은 초안에 남습니다.",
    "alternatives.stale": "글이 변경되었습니다. 제안을 다시 생성하세요.",
    "alternatives.placement.title": "글의 현재 제목을 바꿉니다.",
    "alternatives.placement.opening": "첫 문단을 바꿉니다. 제목, 목록 또는 코드 블록으로 시작하면 그 앞에 추가합니다.",
    "alternatives.placement.discussion": "글의 끝에 토론 질문을 추가합니다。",
    "alternatives.empty": "다른 제안이 없습니다. 다시 생성하세요.",
    "alternatives.close": "닫기",
    "alternatives.again": "다시 생성",
    "alternatives.use": "선택한 제안 사용",
    "alternatives.generate": "제안 생성",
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

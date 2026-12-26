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


export const ptBR: Record<MessageId, string> = {
    "alternatives.action": "Explorar alternativas",
    "alternatives.styleGuidance": "As orientações salvas também guiam títulos, aberturas e perguntas no chat e na janela. Você pode " +
        "definir regras por tipo: títulos curtos e factuais, aberturas informais e perguntas abertas.",
    "alternatives.title": "Títulos",
    "alternatives.opening": "Parágrafo inicial",
    "alternatives.discussion": "Pergunta para discussão",
    "alternatives.current": "Título atual: {title}",
    "alternatives.pending": "Processando… Você pode fechar esta janela e continuar escrevendo.",
    "alternatives.error": "Não foi possível concluir a ação. Confira seu Modelo do aplicativo e tente novamente. Alterações não salvas ficam no Rascunho.",
    "alternatives.stale": "O Artigo mudou. Gere novas sugestões.",
    "alternatives.placement.title": "Substitui o título atual do Artigo.",
    "alternatives.placement.opening": "Substitui o primeiro parágrafo ou é adicionado antes de um título, lista ou bloco de código inicial.",
    "alternatives.placement.discussion": "Adiciona uma pergunta ao final do Artigo.",
    "alternatives.empty": "Nenhuma sugestão diferente. Tente gerar novamente.",
    "alternatives.close": "Fechar",
    "alternatives.again": "Gerar novamente",
    "alternatives.use": "Usar seleção",
    "alternatives.generate": "Gerar sugestões",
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

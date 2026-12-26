import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Execução do modelo",
    "settings.modelExecutionPolicy.description": "Os limites do primeiro token e de inatividade do fluxo se aplicam a cada chamada ao " +
        "modelo. Desativado remove esse limite para modelos locais mais lentos. O limite de tempo " +
        "da solicitação do Assistant nas configurações de IA continua valendo para toda a " +
        "solicitação, incluindo novas tentativas. O número de tentativas conta chamadas " +
        "adicionais após a primeira; só chamadas seguras podem ser repetidas, e cada chamada " +
        "extra pode gerar custos do provedor. Um Retry-After do provedor acima do máximo " +
        "interrompe essa tentativa. Cada conexão herda os padrões até você substituir um campo; " +
        "escolha Herdar padrão para redefini-lo.",
    "settings.modelExecutionPolicy.connections": "Exceções por conexão",
    "settings.modelExecutionPolicy.connectionsHint": "Defina outros limites somente se o modelo da conexão precisar. Herdar padrão redefine um " +
        "campo individual.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Tempo até o primeiro token",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Máximo de segundos para aguardar a primeira saída do modelo. Desativado remove esse " +
        "limite por chamada.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Tempo de inatividade do fluxo",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Máximo de segundos sem atualizações do fluxo. Desativado permite pausas de modelos " +
        "locais mais lentos.",
    "settings.modelExecutionPolicy.maxRetries": "Máximo de novas tentativas",
    "settings.modelExecutionPolicy.maxRetriesHint": "Tentativas adicionais após a chamada original, de 0 a 5. Só chamadas seguras antes de " +
        "saída ou efeitos são repetidas; chamadas extras podem gerar custos.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After máximo",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Maior espera Retry-After do provedor aceita pelo Warplyn. Uma espera maior interrompe a " +
        "tentativa. A variação interna do intervalo continua automática.",
    "settings.modelExecutionPolicy.inherit": "Herdar padrão",
    "settings.modelExecutionPolicy.off": "Desativado",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "Modelo de aplicativo",
    "settings.appModelHint": "Usado para recursos do Warplyn, como resumos e títulos. Se não for definido, Warplyn usará o modelo padrão.",
    "settings.useDefaultModel": "Usar modelo padrão",
} satisfies Partial<Record<MessageId, string>>;


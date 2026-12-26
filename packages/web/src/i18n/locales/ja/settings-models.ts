import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "モデル実行",
    "settings.modelExecutionPolicy.description": "初回トークンとストリームの無通信時間の制限は、モデル呼び出しごとに適用されます。オフにすると、低速なローカルモデルではその制限を無効にできます。AI 設定の Assistant " +
        "リクエスト時間制限は、再試行を含むリクエスト全体に引き続き適用されます。再試行回数は初回後の追加試行数です。安全な呼び出しのみ再試行され、追加の試行には料金が発生する場合があり" +
        "ます。プロバイダーの Retry-After " +
        "が上限を超えると、その再試行は停止します。各接続は項目を上書きするまで既定値を継承します。既定値を継承を選ぶと個別設定をリセットできます。",
    "settings.modelExecutionPolicy.connections": "接続ごとの上書き",
    "settings.modelExecutionPolicy.connectionsHint": "接続先のモデルに別の制限が必要な場合のみ値を変更します。既定値を継承すると、その項目をリセットします。",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "初回トークンの待ち時間",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "モデル呼び出しで最初の出力が届くまでの最大秒数です。オフにすると呼び出しごとの制限が無効になります。",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "ストリーム無通信時間",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "ストリーム更新の間に許容する最大秒数です。オフにすると低速なローカルモデルの一時停止を許容します。",
    "settings.modelExecutionPolicy.maxRetries": "最大再試行回数",
    "settings.modelExecutionPolicy.maxRetriesHint": "初回の後に追加する試行を 0 から 5 まで指定します。出力や副作用の前に安全な呼び出しのみ再試行し、追加試行には料金が発生する場合があります。",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After の上限",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Warplyn が受け入れるプロバイダーの Retry-After 最大待機時間です。これを超えると再試行を停止します。アプリ内のジッターは自動で適用されます。",
    "settings.modelExecutionPolicy.inherit": "既定値を継承",
    "settings.modelExecutionPolicy.off": "オフ",
    "settings.modelExecutionPolicy.seconds": "{count} 秒",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "アプリ用モデル",
    "settings.appModelHint": "要約やタイトルなど、Warplynの機能に使用します。未設定の場合は既定のモデルを使用します。",
    "settings.useDefaultModel": "既定のモデルを使用",
} satisfies Partial<Record<MessageId, string>>;


import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "모델 실행",
    "settings.modelExecutionPolicy.description": "첫 토큰 시간과 스트림 유휴 제한은 모델을 호출할 때마다 적용됩니다. 끄면 느린 로컬 모델을 위해 해당 제한을 사용하지 않습니다. AI 설정의 " +
        "Assistant 요청 시간 제한은 재시도를 포함한 전체 요청에 계속 적용됩니다. 재시도 횟수는 첫 시도 이후의 추가 시도 수입니다. 안전한 호출만 다시 " +
        "시도하며 추가 호출에는 요금이 발생할 수 있습니다. 제공자의 Retry-After가 최댓값보다 길면 해당 재시도를 중단합니다. 각 연결은 필드를 변경하기 " +
        "전까지 기본값을 상속하며, 기본값 상속을 선택하면 개별 필드를 초기화합니다.",
    "settings.modelExecutionPolicy.connections": "연결별 재정의",
    "settings.modelExecutionPolicy.connectionsHint": "연결에 사용된 모델에 다른 제한이 필요한 경우에만 값을 바꾸세요. 기본값 상속은 개별 필드를 초기화합니다.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "첫 토큰 시간 제한",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "모델 출력이 처음 시작될 때까지 기다리는 최대 시간(초)입니다. 끄면 호출별 제한을 사용하지 않습니다.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "스트림 유휴 제한",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "스트림 업데이트 사이의 최대 정지 시간(초)입니다. 끄면 느린 로컬 모델의 중단을 허용합니다.",
    "settings.modelExecutionPolicy.maxRetries": "최대 재시도",
    "settings.modelExecutionPolicy.maxRetriesHint": "원래 호출 이후의 추가 시도 횟수를 0~5로 설정합니다. 출력이나 효과가 생기기 전 안전한 호출만 재시도하며 추가 시도에는 요금이 발생할 수 있습니다.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After 최댓값",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Warplyn이 수용할 수 있는 제공자 Retry-After 최대 대기 시간입니다. 더 긴 시간은 해당 재시도를 중단합니다. 내부 백오프 지터는 자동으로 적용됩니다.",
    "settings.modelExecutionPolicy.inherit": "기본값 상속",
    "settings.modelExecutionPolicy.off": "끄기",
    "settings.modelExecutionPolicy.seconds": "{count}초",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "앱 모델",
    "settings.appModelHint": "요약, 제목 등 Warplyn 기능에 사용합니다. 설정하지 않으면 기본 모델을 사용합니다.",
    "settings.useDefaultModel": "기본 모델 사용",
} satisfies Partial<Record<MessageId, string>>;


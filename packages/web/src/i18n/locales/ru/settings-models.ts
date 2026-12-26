import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Выполнение модели",
    "settings.modelExecutionPolicy.description": "Ограничения ожидания первого токена и простоя потока действуют для каждого вызова " +
        "модели. Отключение убирает это ограничение для более медленных локальных моделей. Лимит " +
        "времени запроса Assistant в настройках ИИ по-прежнему ограничивает весь запрос, включая " +
        "повторы. Число повторов указывает дополнительные попытки после первой; повторять можно " +
        "только безопасные вызовы, каждый может повлиять на счёт провайдера. Если Retry-After " +
        "провайдера выше предела, повтор останавливается. Каждое подключение наследует значения " +
        "по умолчанию, пока вы не измените поле; выберите Наследовать по умолчанию, чтобы " +
        "сбросить переопределение.",
    "settings.modelExecutionPolicy.connections": "Переопределения подключений",
    "settings.modelExecutionPolicy.connectionsHint": "Задавайте другие лимиты только если они нужны модели в подключении. Наследование " +
        "значения по умолчанию сбрасывает отдельное поле.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Ожидание первого токена",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Максимум секунд ожидания первого вывода модели. Отключение убирает это ограничение для вызова.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Лимит простоя потока",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Максимум секунд между обновлениями потока. Отключение разрешает медленным локальным " +
        "моделям делать паузы.",
    "settings.modelExecutionPolicy.maxRetries": "Максимум повторов",
    "settings.modelExecutionPolicy.maxRetriesHint": "Дополнительные попытки после исходного вызова, от 0 до 5. Повторяются только безопасные " +
        "вызовы до вывода или эффектов; дополнительные вызовы могут стоить денег.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Максимум Retry-After",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Максимальная задержка Retry-After провайдера, которую примет Warplyn. Большая задержка " +
        "останавливает повтор. Внутренний случайный интервал настраивать не нужно.",
    "settings.modelExecutionPolicy.inherit": "Наследовать по умолчанию",
    "settings.modelExecutionPolicy.off": "Выкл.",
    "settings.modelExecutionPolicy.seconds": "{count} с",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "Модель приложения",
    "settings.appModelHint": "Используется для функций Warplyn, например кратких описаний и названий. Если не выбрана, используется модель по умолчанию.",
    "settings.useDefaultModel": "По умолчанию",
} satisfies Partial<Record<MessageId, string>>;


import type { MessageId } from "../../messages.js";


export const settingsMessages = {
    "settings.about": "О Warplyn",
    "settings.aboutDescription": "Рабочая область для письма с локальным хранением и ИИ-помощником, когда нужна помощь.",
    "settings.activateConnectionShort": "Включить",
    "settings.activeConnection": "Активное подключение",
    "settings.activeConnectionShort": "Активно",
    "settings.addApiKey": "Добавить ключ API",
    "settings.addApiKeyButton": "Добавить ключ API",
    "settings.addApiKeyHint": (
        "Warplyn проверит ключ и сохранит его в Диспетчере учётных данных Windows. Ключ не отображается и не сохраняетс" +
        "я в данных Warplyn."
    ),
    "settings.addConnection": "Добавить подключение к ИИ",
    "settings.addConnectionButton": "Добавить подключение",
    "settings.addCustomProfile": "Добавить профиль",
    "settings.addFavoriteModel": "Добавить {model} в избранное",
    "settings.ai": "ИИ-помощник",
    "settings.allowNetworkAccess": "Разрешить",
    "settings.animations": "Анимация",
    "settings.animationsHint": (
        "Анимировать индикаторы, сообщения помощника и эффекты интерфейса. Настройка уменьшения движения на устройстве " +
        "сохраняет приоритет."
    ),
    "settings.apiKey": "Ключ API",
    "settings.apiKeyHint": "Вставьте ключ провайдера ИИ, обновите список моделей и выберите модель по умолчанию.",
    "settings.apiKeyPlaceholder": "Вставьте ключ API",
    "settings.appModel": "Модель приложения",
    "settings.appModelHint": "Используется для функций Warplyn, например кратких описаний и названий. Если не выбрана, используется модель по умолчанию.",
    "settings.appearanceAndLanguage": "Оформление и язык",
    "settings.appearanceHint": "Выберите оформление Warplyn. Системное оформление следует настройкам устройства и обновляется, пока Warplyn открыт.",
    "settings.applyAppearance": "Применить сейчас",
    "settings.assistantBehavior": "Редактирование и запросы",
    "settings.assistantRequestTimeout": "Лимит времени запроса ИИ",
    "settings.assistantRequestTimeoutHint": (
        "Останавливает запросы помощника и прямые операции с текстом по истечении этого времени, включая повторы и об" +
        "язательные проверки. При превышении времени статья не меняется."
    ),
    "settings.assistantSendMode": "Отправлять клавишами",
    "settings.assistantSendModeHint": "Выберите, отправляет ли Enter запрос или добавляет новую строку.",
    "settings.backToWorkspace": "Назад",
    "settings.chooseConnectionMethod": "Как вы хотите предоставить ключ?",
    "settings.chooseConnectionMethodHint": "Выберите один способ. Другое подключение можно добавить позже.",
    "settings.chooseModel": "Выберите модель",
    "settings.clearKeyBinding": "Очистить",
    "settings.clearModelSearch": "Очистить поиск моделей",
    "settings.configuredConnections": "Настроенные подключения",
    "settings.configuredConnectionsHint": (
        "Настройки подключений сохраняются локально. Активные подключения предоставляют модели. Ключ не хранится здесь " +
        "и не отображается."
    ),
    "settings.connectionAddFailed": "Не удалось добавить подключение к ИИ. Настройки не изменены. Проверьте данные и повторите попытку.",
    "settings.connectionHint": "Ключ провайдера остаётся конфиденциальным на этом компьютере. Warplyn хранит только имя места его хранения.",
    "settings.connectionName": "Название подключения",
    "settings.connectionNameHint": "Используйте понятное название, например «Личный ИИ».",
    "settings.connectionNamePlaceholder": "Например, Личный ИИ",
    "settings.connectionRemoveFailed": "Не удалось удалить подключение к ИИ. Оно доступно в настройках. Повторите попытку.",
    "settings.connectionUpdateFailed": "Не удалось обновить подключение к ИИ. Прежние настройки не изменены. Повторите попытку.",
    "settings.connections": "Подключения",
    "settings.copyTelemetryIdentifier": "Копировать ID",
    "settings.customProfileInvalid": "Введите название и целое неотрицательное число символов.",
    "settings.customProfileLimit": "Свой лимит символов",
    "settings.customProfileLimitHint": "Неотрицательный рекомендательный лимит. Он никогда не мешает копированию.",
    "settings.customProfileName": "Название своего профиля",
    "settings.customProfileNameHint": "Локальное название вашего лимита для публикации.",
    "settings.customProfiles": "Свои профили",
    "settings.customProfilesHint": "Добавьте столько локальных профилей лимита символов, сколько нужно.",
    "settings.daily": "Ежедневно",
    "settings.dark": "Тёмное",
    "settings.dateAndTime": "Дата и время",
    "settings.dateFormat": "Формат даты",
    "settings.dateFormatHint": "Меняет отображение дат в Warplyn. Сохранённые даты и история версий не меняются.",
    "settings.dayFirstDots": "ДД.ММ.ГГГГ",
    "settings.dayFirstSlash": "ДД/ММ/ГГГГ",
    "settings.deactivateConnectionShort": "Выключить",
    "settings.defaultArticleLanguage": "Язык новых статей",
    "settings.defaultArticleLanguageHint": "Используется для новых статей, если вы не выбрали язык сами. Существующие статьи не меняются.",
    "settings.defaultAssistantEditMode": "Режим редактирования помощника по умолчанию",
    "settings.defaultAssistantEditModeHint": (
        "Новые диалоги статей используют этот режим; существующие сохраняют свой. Прямой режим пропускает про" +
        "верку предложений только для явно запрошенных вами правок. Остальные предложения требуют проверки."
    ),
    "settings.defaultModel": "Модель по умолчанию",
    "settings.defaultModelHint": "Используется для работы ИИ, если для задачи не выбрана другая модель.",
    "settings.defaultTranslationLanguages": "Языки перевода",
    "settings.defaultTranslationLanguagesHint": "Выбираются при создании нового перевода. Вы можете изменить их до генерации.",
    "settings.deleteData": "Удалить локальные данные",
    "settings.deleteLocalData": "Удалить все локальные данные",
    "settings.deleteLocalDataFailed": "Не удалось удалить локальные данные. Полное удаление не подтверждено.",
    "settings.deleteLocalDataHint": (
        "Навсегда удаляет статьи, чекпоинты, сохранённые версии, историю помощника, данные стиля, настройки и" +
        " локальные резервные копии в папке данных Warplyn. В окне подтверждения можно сначала создать провер" +
        "енную резервную копию."
    ),
    "settings.documentation": "Документация",
    "settings.downloadUpdate": "Скачать",
    "settings.environmentName": "Имя переменной окружения",
    "settings.environmentNameHint": "Имя, используемое при запуске локального сервиса. Ключ никогда не отображается.",
    "settings.environmentNamePlaceholder": "Например, AI_API_KEY",
    "settings.environmentVariable": "Переменная окружения",
    "settings.example": "Пример: {value}",
    "settings.favoriteModels": "Избранное",
    "settings.general": "Общие",
    "settings.general.interfaceLocale.english": "Английский",
    "settings.includePrereleaseUpdates": "Включать предварительные выпуски",
    "settings.includePrereleaseUpdatesHint": "Если выключено, Warplyn предлагает только стабильные выпуски.",
    "settings.interfaceLanguage": "Язык интерфейса",
    "settings.interfaceLanguageHint": "Меняет язык элементов управления и сообщений Warplyn.",
    "settings.isoDate": "ГГГГ-ММ-ДД",
    "settings.keyBindingCategory.assistant": "Помощник",
    "settings.keyBindingCategory.editing": "Редактирование",
    "settings.keyBindingCategory.general": "Общие",
    "settings.keyBindingCategory.window": "Окно",
    "settings.keyBindingCategory.workspace": "Панели и разделы",
    "settings.keyBindingConflict": "Сначала удалите или измените это сочетание.",
    "settings.keyBindingConflictTitle": "Назначено команде",
    "settings.keyBindings": "Сочетания клавиш",
    "settings.keyBindingsIntro": "Выберите сочетания клавиш Warplyn на этом компьютере. Изменения применяются к дальнейшей работе и не меняют статьи.",
    "settings.languageDefaults": "Языки по умолчанию",
    "settings.light": "Светлое",
    "settings.loading": "Загрузка настроек…",
    "settings.loadingFailed": "Не удалось загрузить настройки. Сохранённые настройки не изменены. Обновите страницу и повторите попытку.",
    "settings.localTimeZone": "местное время",
    "settings.managedCredential": "Сохранённые учётные данные",
    "settings.mitLicense": "Лицензия MIT",
    "settings.model": "Модель",
    "settings.modelHint": "Проверьте подключение и обновите список доступных моделей перед выбором.",
    "settings.modelSaveFailed": "Не удалось сохранить выбор моделей. Предыдущие настройки не изменены. Повторите попытку.",
    "settings.modelVendor.openai": "OpenAI",
    "settings.modelVendor.other": "Другие",
    "settings.modelVendorFilters": "Фильтр моделей по разработчику",
    "settings.models": "Модели",
    "settings.modelsLoadFailed": "Не удалось загрузить доступные модели. Настройки не изменены. Повторите попытку.",
    "settings.monthFirstSlash": "ММ/ДД/ГГГГ",
    "settings.navigation": "Навигация по настройкам",
    "settings.noMatchingModels": "Нет моделей, соответствующих фильтру.",
    "settings.noModels": "Доступных моделей пока нет",
    "settings.off": "Выключено",
    "settings.on": "Включено",
    "settings.openQuickStart": "Открыть быстрый старт",
    "settings.preferredAppearance": "Оформление",
    "settings.privacyAndDiagnostics": "Конфиденциальность и диагностика",
    "settings.profileCharacters": "{label}: {count} символов",
    "settings.projectResources": "Ресурсы проекта",
    "settings.provider": "Провайдер",
    "settings.provider.anthropic": "Anthropic",
    "settings.provider.deepseek": "DeepSeek",
    "settings.provider.google": "Google Gemini API",
    "settings.provider.openai": "OpenAI",
    "settings.provider.opencode": "OpenCode Zen",
    "settings.provider.xai": "xAI Grok",
    "settings.providerHint": "Выберите сервис, выдавший этот ключ API.",
    "settings.proposalDiffStripes": "Полосатые изменения предложений",
    "settings.proposalDiffStripesHint": "Диагональные узоры различают исходный и предложенный текст.",
    "settings.providerLimitations": (
        "Доступные редакторские операции зависят от выбранной модели. Проверка фактов по источникам, структур" +
        "ированный вывод и настройка рассуждений могут быть недоступны."
    ),
    "settings.providers": "Провайдеры",
    "settings.publishing": "Публикация",
    "settings.publishingProfile": "Профиль лимита символов",
    "settings.publishingProfileHint": "Показывает приближение текста к этой длине. Лимит рекомендательный и не мешает копированию.",
    "settings.publishingProfileNote": (
        "Профиль используется в строке состояния статьи и при копировании. На этой основе будут доступны редактируемые " +
        "пользовательские профили."
    ),
    "settings.publishingProfiles": "Профили публикации",
    "settings.publishingSaveFailed": "Не удалось сохранить настройки публикации. Прежние настройки не изменены. Повторите попытку.",
    "settings.quickStart": "Быстрый старт",
    "settings.quickStartHint": "Узнайте, как устроены статьи, помощник и ключи моделей.",
    "settings.reasoningEffort": "Уровень рассуждений",
    "settings.reasoningEffortHint": "Определяет объём работы модели перед ответом. Более высокий уровень может потребовать больше времени.",
    "settings.reasoningHigh": "Высокий",
    "settings.reasoningLow": "Низкий",
    "settings.reasoningMedium": "Средний",
    "settings.recordKeyBinding": "Задать сочетание клавиш: {command}",
    "settings.recordingKeyBinding": "Нажмите сочетание клавиш…",
    "settings.refreshModels": "Обновить список",
    "settings.remove": "Удалить",
    "settings.removeConnection": "Удалить подключение",
    "settings.removeConnectionDescription": (
        "Подключение {connectionName} будет удалено из Warplyn. Переменная окружения и её ключ останутся на к" +
        "омпьютере."
    ),
    "settings.removeConnectionShort": "Удалить",
    "settings.removeConnectionTitle": "Удалить подключение к ИИ?",
    "settings.removeCustomDefaultDescription": "Удалить <profile>{name}</profile>? Профилем публикации по умолчанию снова станет стандартный.",
    "settings.removeCustomProfile": "Удалить {name}",
    "settings.removeCustomProfileDescription": "Удалить <profile>{name}</profile> из локальных профилей публикации?",
    "settings.removeCustomProfileTitle": "Удалить свой профиль?",
    "settings.removeFavoriteModel": "Удалить {model} из избранного",
    "settings.renameConnection": "Переименовать подключение",
    "settings.renameConnectionHint": "Выберите локальное название подключения.",
    "settings.renameConnectionShort": "Переименовать",
    "settings.renameConnectionTitle": "Переименовать подключение к ИИ",
    "settings.reportProblem": "Сообщить о проблеме",
    "settings.requestTimeoutMinutes": "{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}",
    "settings.requestTimeoutUnlimited": "Без ограничений",
    "settings.resetDateFormat": "Как в системе",
    "settings.resetKeyBinding": "По умолчанию",
    "settings.resetTimeFormat": "Как в системе",
    "settings.resetTimeZone": "Как в системе",
    "settings.retry": "Повторить",
    "settings.saveConnectionName": "Сохранить название",
    "settings.saveCustomProfile": "Сохранить",
    "settings.saveFailed": "Не удалось сохранить настройки. Предыдущие настройки не изменены. Повторите попытку.",
    "settings.saved": "Сохранено",
    "settings.saving": "Сохранение…",
    "settings.searchModels": "Поиск моделей",
    "settings.securityUpdate": "Обновление безопасности",
    "settings.sendWithCtrlEnter": "Ctrl + Enter",
    "settings.sendWithEnter": "Enter",
    "settings.showExecutionProgress": "Показывать ход выполнения",
    "settings.showExecutionProgressHint": "Показывать текущее действие и сворачиваемый список действий в чате помощника.",
    "settings.sourceCode": "Исходный код",
    "settings.specificModelHint": "Оставьте модель по умолчанию, если для этой задачи не нужна другая.",
    "settings.specificModels": "Модели для отдельных задач",
    "settings.specificModelsHint": "Выберите модель для задачи или используйте модель по умолчанию. Это влияет только на будущие запросы к ИИ.",
    "settings.spelling": "Правописание",
    "settings.system": "Системное",
    "settings.systemDateFormat": "Системный формат даты ({value})",
    "settings.systemTimeFormat": "Системный формат времени ({value})",
    "settings.systemTimeZone": "Системный часовой пояс {timeZone}",
    "settings.telemetry": "Отправлять данные диагностики и использования",
    "settings.telemetryDetails": "Подробнее о телеметрии",
    "settings.telemetryDisclosure": (
        "Телеметрия по умолчанию выключена. Включите отправку, чтобы помочь понять ваш опыт и улучшить Warply" +
        "n. Её можно выключить в любой момент: сбор прекратится, но уже отправленные данные не будут отозваны" +
        "."
    ),
    "settings.telemetryHint": (
        "Помогите улучшить Warplyn, отправляя в PostHog псевдонимные события надёжности и использования. Текс" +
        "т статей, запросы, ответы ИИ и ключи API никогда не включаются."
    ),
    "settings.telemetryIdentifier": "Идентификатор телеметрии",
    "settings.telemetryIdentifierCopied": "Идентификатор телеметрии скопирован.",
    "settings.telemetryIdentifierHint": (
        "Укажите этот идентификатор при запросе удаления. Скопируйте его до выключения телеметрии: при выключении он уд" +
        "аляется."
    ),
    "settings.telemetrySaveFailed": "Не удалось сохранить выбор. Предыдущая настройка не изменена. Повторите попытку.",
    "settings.telemetryUnavailable": "Телеметрия доступна только в настроенной сборке приложения.",
    "settings.timeFormat": "Формат времени",
    "settings.timeFormatHint": "Меняет отображение времени в Warplyn. Сохранённые даты и история версий не меняются.",
    "settings.timeZone": "Часовой пояс",
    "settings.timeZoneHint": (
        "Системный часовой пояс следует настройкам устройства. Выберите регион, чтобы сохранять его время в п" +
        "оездках. Меняется только отображение времени, а не сохранённые метки."
    ),
    "settings.twelveHour": "12-часовой",
    "settings.twentyFourHour": "24-часовой",
    "settings.useConnection": "Использовать",
    "settings.useConnectionShort": "Использовать",
    "settings.useDefaultModel": "По умолчанию",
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
} satisfies Partial<Record<MessageId, string>>;

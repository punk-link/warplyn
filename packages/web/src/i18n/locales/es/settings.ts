import type { MessageId } from "../../messages.js";


export const settingsMessages = {
    "settings.about": "Acerca de Warplyn",
    "settings.aboutDescription": "Un espacio de escritura que prioriza el trabajo local, con un asistente editorial de IA cuando necesitas ayuda.",
    "settings.activateConnectionShort": "Activar",
    "settings.activeConnection": "Conexión activa",
    "settings.activeConnectionShort": "Activa",
    "settings.addApiKey": "Añadir una clave de API",
    "settings.addApiKeyButton": "Añadir clave de API",
    "settings.addApiKeyHint": (
        "Warplyn verifica la clave y la guarda en el Administrador de credenciales de Windows. Nunca se muestra ni se g" +
        "uarda en los datos de Warplyn."
    ),
    "settings.addConnection": "Añadir una conexión de IA",
    "settings.addConnectionButton": "Añadir conexión",
    "settings.addCustomProfile": "Añadir perfil",
    "settings.addFavoriteModel": "Añadir {model} a favoritos",
    "settings.ai": "Asistente de IA",
    "settings.allowNetworkAccess": "Permitir",
    "settings.animations": "Animaciones",
    "settings.animationsHint": (
        "Anima indicadores, mensajes del asistente y efectos de la interfaz. Se respetan las preferencias de movimiento" +
        " reducido del dispositivo."
    ),
    "settings.apiKey": "Clave de API",
    "settings.apiKeyHint": "Pega la clave de tu proveedor de IA, actualiza la lista de modelos y elige uno predeterminado.",
    "settings.apiKeyPlaceholder": "Pega tu clave de API",
    "settings.appModel": "Modelo de la aplicación",
    "settings.appModelHint": "Se usa para funciones de Warplyn como resúmenes y títulos. Si no se establece, Warplyn usa el modelo predeterminado.",
    "settings.appearanceAndLanguage": "Apariencia e idioma",
    "settings.appearanceHint": (
        "Elige la apariencia de Warplyn. Sistema sigue las preferencias del dispositivo y se actualiza mientr" +
        "as Warplyn está abierto."
    ),
    "settings.applyAppearance": "Aplicar ahora",
    "settings.assistantBehavior": "Edición y solicitudes",
    "settings.assistantRequestTimeout": "Tiempo límite de las solicitudes de IA",
    "settings.assistantRequestTimeoutHint": (
        "Detiene las solicitudes del asistente y las operaciones de escritura directas tras este tiempo, incluidos los " +
        "reintentos y las comprobaciones necesarias. El artículo no cambia si se agota el tiempo."
    ),
    "settings.assistantSendMode": "Enviar con",
    "settings.assistantSendModeHint": "Elige si Intro envía la solicitud o añade una línea.",
    "settings.backToWorkspace": "Volver",
    "settings.chooseConnectionMethod": "¿Cómo quieres proporcionar tu clave?",
    "settings.chooseConnectionMethodHint": "Elige un método. Puedes añadir otra conexión más adelante.",
    "settings.chooseModel": "Elegir un modelo",
    "settings.clearKeyBinding": "Borrar",
    "settings.clearModelSearch": "Borrar búsqueda de modelos",
    "settings.configuredConnections": "Conexiones configuradas",
    "settings.configuredConnectionsHint": (
        "Esta configuración se guarda localmente. Las conexiones activas aportan modelos. Tu clave no se guarda ni se m" +
        "uestra."
    ),
    "settings.connectionAddFailed": "No se pudo añadir esa conexión de IA. La configuración no ha cambiado. Comprueba los datos e inténtalo de nuevo.",
    "settings.connectionHint": "La clave de tu proveedor permanece privada en este equipo. Warplyn solo guarda el nombre de donde se almacena.",
    "settings.connectionName": "Nombre de la conexión",
    "settings.connectionNameHint": "Usa un nombre que reconozcas, como IA personal.",
    "settings.connectionNamePlaceholder": "Por ejemplo, IA personal",
    "settings.connectionRemoveFailed": "No se pudo eliminar esa conexión de IA. Sigue disponible en la configuración. Inténtalo de nuevo.",
    "settings.connectionUpdateFailed": "No se pudo actualizar esa conexión de IA. Se conserva la configuración anterior. Inténtalo de nuevo.",
    "settings.connections": "Conexiones",
    "settings.copyTelemetryIdentifier": "Copiar ID",
    "settings.customProfileInvalid": "Introduce un nombre y un límite de caracteres entero no negativo.",
    "settings.customProfileLimit": "Límite personalizado de caracteres",
    "settings.customProfileLimitHint": "Un límite orientativo no negativo. Nunca impide copiar.",
    "settings.customProfileName": "Nombre del perfil personalizado",
    "settings.customProfileNameHint": "El nombre local de tu límite de publicación personalizado.",
    "settings.customProfiles": "Perfiles personalizados",
    "settings.customProfilesHint": "Añade todos los perfiles locales de límite de caracteres que necesites.",
    "settings.daily": "Diaria",
    "settings.dark": "Oscuro",
    "settings.dateAndTime": "Fecha y hora",
    "settings.dateFormat": "Formato de fecha",
    "settings.dateFormatHint": "Cambia cómo se muestran las fechas en Warplyn. No modifica las fechas guardadas ni el historial de versiones.",
    "settings.dayFirstDots": "DD.MM.AAAA",
    "settings.dayFirstSlash": "DD/MM/AAAA",
    "settings.deactivateConnectionShort": "Desactivar",
    "settings.defaultArticleLanguage": "Idioma predeterminado de los artículos",
    "settings.defaultArticleLanguageHint": "Se usa para artículos nuevos cuando no eliges un idioma. Los artículos existentes no cambian.",
    "settings.defaultAssistantEditMode": "Modo de edición predeterminado del asistente",
    "settings.defaultAssistantEditModeHint": (
        "Las conversaciones de artículos nuevos usan este modo; las existentes conservan el suyo. El modo dir" +
        "ecto omite la revisión de propuestas solo en las ediciones que solicitas explícitamente. Las demás p" +
        "ropuestas siguen necesitando revisión."
    ),
    "settings.defaultModel": "Modelo predeterminado",
    "settings.defaultModelHint": "Se usa para tareas de IA salvo que una tarea tenga su propio modelo.",
    "settings.defaultTranslationLanguages": "Idiomas de traducción predeterminados",
    "settings.defaultTranslationLanguagesHint": "Se preseleccionan al iniciar una nueva traducción. Puedes cambiar los destinos antes de generar.",
    "settings.deleteData": "Eliminar datos locales",
    "settings.deleteLocalData": "Eliminar todos los datos locales",
    "settings.deleteLocalDataFailed": "No se pudieron eliminar los datos locales. No se ha informado de una eliminación completa.",
    "settings.deleteLocalDataHint": (
        "Elimina de forma permanente los artículos, puntos de control, versiones guardadas, historial del asi" +
        "stente, datos de estilo, configuración y copias locales de la carpeta de datos de Warplyn. Puedes cr" +
        "ear primero una copia verificada en la confirmación."
    ),
    "settings.documentation": "Documentación",
    "settings.downloadUpdate": "Descargar",
    "settings.environmentName": "Nombre de la variable de entorno",
    "settings.environmentNameHint": "El nombre que se usa al iniciar el servicio local. Tu clave nunca se muestra.",
    "settings.environmentNamePlaceholder": "Por ejemplo, AI_API_KEY",
    "settings.environmentVariable": "Variable de entorno",
    "settings.example": "Ejemplo: {value}",
    "settings.favoriteModels": "Favoritos",
    "settings.general": "General",
    "settings.general.interfaceLocale.english": "English",
    "settings.includePrereleaseUpdates": "Incluir versiones preliminares",
    "settings.includePrereleaseUpdatesHint": "Si está desactivado, Warplyn solo ofrece versiones estables.",
    "settings.interfaceLanguage": "Idioma de la interfaz",
    "settings.interfaceLanguageHint": "Cambia el idioma de los controles y mensajes de Warplyn. No cambia el contenido de tus artículos.",
    "settings.isoDate": "AAAA-MM-DD",
    "settings.keyBindingCategory.assistant": "Asistente editorial",
    "settings.keyBindingCategory.editing": "Edición",
    "settings.keyBindingCategory.general": "General",
    "settings.keyBindingCategory.window": "Ventana",
    "settings.keyBindingCategory.workspace": "Paneles y vistas",
    "settings.keyBindingConflict": "Bórralo o cámbialo primero.",
    "settings.keyBindingConflictTitle": "Asignado a",
    "settings.keyBindings": "Atajos de teclado",
    "settings.keyBindingsIntro": "Elige los atajos que usa Warplyn en este equipo. Los cambios afectan al uso futuro y nunca modifican un artículo.",
    "settings.languageDefaults": "Idiomas",
    "settings.light": "Claro",
    "settings.loading": "Cargando configuración…",
    "settings.loadingFailed": "No se pudo cargar la configuración. La configuración guardada no ha cambiado. Recarga e inténtalo de nuevo.",
    "settings.localTimeZone": "hora local",
    "settings.managedCredential": "Credencial gestionada",
    "settings.mitLicense": "Licencia MIT",
    "settings.model": "Modelo",
    "settings.modelHint": "Comprueba una conexión y actualiza sus modelos disponibles antes de elegir uno.",
    "settings.modelSaveFailed": "No se pudieron guardar las preferencias de modelos. Se conserva la configuración anterior. Inténtalo de nuevo.",
    "settings.modelVendor.openai": "OpenAI",
    "settings.modelVendor.other": "Otros",
    "settings.modelVendorFilters": "Filtrar modelos por proveedor",
    "settings.models": "Modelos",
    "settings.modelsLoadFailed": "No se pudieron cargar los modelos disponibles. La configuración no ha cambiado. Inténtalo de nuevo.",
    "settings.monthFirstSlash": "MM/DD/AAAA",
    "settings.navigation": "Navegación de configuración",
    "settings.noMatchingModels": "No hay modelos que coincidan con este filtro.",
    "settings.noModels": "Aún no hay modelos disponibles",
    "settings.off": "Desactivado",
    "settings.on": "Activado",
    "settings.openQuickStart": "Abrir guía rápida",
    "settings.preferredAppearance": "Apariencia preferida",
    "settings.privacyAndDiagnostics": "Privacidad y diagnóstico",
    "settings.profileCharacters": "{label}: {count} caracteres",
    "settings.projectResources": "Recursos del proyecto",
    "settings.provider": "Proveedor",
    "settings.provider.anthropic": "Anthropic",
    "settings.provider.deepseek": "DeepSeek",
    "settings.provider.google": "Google Gemini API",
    "settings.provider.openai": "OpenAI",
    "settings.provider.opencode": "OpenCode Zen",
    "settings.provider.xai": "xAI Grok",
    "settings.providerHint": "Elige el servicio que emitió esta clave de API.",
    "settings.proposalDiffStripes": "Cambios propuestos con rayas",
    "settings.proposalDiffStripesHint": "Usa patrones diagonales para distinguir el texto original del propuesto.",
    "settings.providerLimitations": (
        "Las operaciones editoriales disponibles dependen del modelo seleccionado. Puede que no estén disponi" +
        "bles la verificación de datos con fuentes, la salida estructurada o los controles de razonamiento."
    ),
    "settings.providers": "Proveedores",
    "settings.publishing": "Publicación",
    "settings.publishingProfile": "Perfil de límite de caracteres",
    "settings.publishingProfileHint": "Muestra cuándo el texto se acerca a esta longitud. El límite es orientativo y nunca impide copiar.",
    "settings.publishingProfileNote": (
        "La barra de estado del artículo y el control de copia usan este perfil. Los perfiles personalizados editables " +
        "ampliarán estas funciones básicas."
    ),
    "settings.publishingProfiles": "Perfiles de publicación",
    "settings.publishingSaveFailed": "No se pudo guardar la configuración de publicación. Se conserva la anterior. Inténtalo de nuevo.",
    "settings.quickStart": "Guía rápida",
    "settings.quickStartHint": "Repasa cómo funcionan los artículos, el asistente y las claves de modelos.",
    "settings.reasoningEffort": "Nivel de razonamiento",
    "settings.reasoningEffortHint": "Controla cuánto trabajo hace el modelo antes de responder. Los niveles altos pueden tardar más.",
    "settings.reasoningHigh": "Alto",
    "settings.reasoningLow": "Bajo",
    "settings.reasoningMedium": "Medio",
    "settings.recordKeyBinding": "Registrar atajo para {command}",
    "settings.recordingKeyBinding": "Pulsa un atajo…",
    "settings.refreshModels": "Actualizar modelos",
    "settings.remove": "Eliminar",
    "settings.removeConnection": "Eliminar conexión",
    "settings.removeConnectionDescription": "Esto elimina {connectionName} de Warplyn. No elimina la variable de entorno ni su clave del equipo.",
    "settings.removeConnectionShort": "Eliminar",
    "settings.removeConnectionTitle": "¿Eliminar conexión de IA?",
    "settings.removeCustomDefaultDescription": "¿Eliminar <profile>{name}</profile>? El perfil de publicación predeterminado volverá a Predeterminado.",
    "settings.removeCustomProfile": "Eliminar {name}",
    "settings.removeCustomProfileDescription": "¿Eliminar <profile>{name}</profile> de tus perfiles locales de publicación?",
    "settings.removeCustomProfileTitle": "¿Eliminar perfil personalizado?",
    "settings.removeFavoriteModel": "Quitar {model} de favoritos",
    "settings.renameConnection": "Cambiar nombre de la conexión",
    "settings.renameConnectionHint": "Elige un nombre local para esta conexión.",
    "settings.renameConnectionShort": "Cambiar nombre",
    "settings.renameConnectionTitle": "Cambiar nombre de la conexión de IA",
    "settings.reportProblem": "Informar de un problema",
    "settings.requestTimeoutMinutes": "{minutes, plural, one {# minuto} other {# minutos}}",
    "settings.requestTimeoutUnlimited": "Sin límite",
    "settings.resetDateFormat": "Usar formato de fecha del sistema",
    "settings.resetKeyBinding": "Restablecer valor predeterminado",
    "settings.resetTimeFormat": "Usar formato de hora del sistema",
    "settings.resetTimeZone": "Usar zona horaria del sistema",
    "settings.retry": "Reintentar",
    "settings.saveConnectionName": "Guardar",
    "settings.saveCustomProfile": "Guardar perfil",
    "settings.saveFailed": "No se pudo guardar la configuración. Se conserva la anterior. Inténtalo de nuevo.",
    "settings.saved": "Guardado",
    "settings.saving": "Guardando…",
    "settings.searchModels": "Buscar modelos",
    "settings.securityUpdate": "Actualización de seguridad",
    "settings.sendWithCtrlEnter": "Ctrl + Intro",
    "settings.sendWithEnter": "Intro",
    "settings.showExecutionProgress": "Mostrar progreso de ejecución",
    "settings.showExecutionProgressHint": "Muestra la acción actual y un historial de actividad desplegable en el chat del asistente.",
    "settings.sourceCode": "Código fuente",
    "settings.specificModelHint": "Mantén Usar modelo predeterminado salvo que esta tarea necesite otro modelo.",
    "settings.specificModels": "Modelos para tareas concretas",
    "settings.specificModelsHint": "Elige un modelo para una tarea o usa el predeterminado. Solo afecta a futuras solicitudes de IA.",
    "settings.spelling": "Ortografía",
    "settings.system": "Sistema",
    "settings.systemDateFormat": "Formato de fecha del sistema ({value})",
    "settings.systemTimeFormat": "Formato de hora del sistema ({value})",
    "settings.systemTimeZone": "Zona horaria del sistema {timeZone}",
    "settings.telemetry": "Compartir datos de diagnóstico y uso",
    "settings.telemetryDetails": "Detalles de telemetría",
    "settings.telemetryDisclosure": (
        "La telemetría está desactivada por defecto. Actívala para ayudarnos a entender tu experiencia y mejo" +
        "rar Warplyn. Puedes desactivarla en cualquier momento; esto detiene la recopilación futura, pero no " +
        "retira los datos ya enviados."
    ),
    "settings.telemetryHint": (
        "Ayúdanos a mejorar Warplyn enviando eventos seudónimos de fiabilidad y uso a PostHog. Nunca se inclu" +
        "ye texto de artículos, instrucciones, respuestas de IA ni claves de API."
    ),
    "settings.telemetryIdentifier": "ID de telemetría",
    "settings.telemetryIdentifierCopied": "ID de telemetría copiado.",
    "settings.telemetryIdentifierHint": (
        "Incluye este ID al solicitar la eliminación. Cópialo antes de desactivar la telemetría, ya que al desactivarla" +
        " se elimina el ID."
    ),
    "settings.telemetrySaveFailed": "No se pudo guardar esta elección. Se conserva la configuración anterior. Inténtalo de nuevo.",
    "settings.telemetryUnavailable": "La telemetría solo está disponible en una aplicación empaquetada y configurada.",
    "settings.timeFormat": "Formato de hora",
    "settings.timeFormatHint": "Cambia cómo se muestran las horas en Warplyn. No modifica las fechas guardadas ni el historial de versiones.",
    "settings.timeZone": "Zona horaria",
    "settings.timeZoneHint": (
        "La zona horaria del sistema sigue la de este dispositivo. Elige una región para mantener su hora cua" +
        "ndo viajes. Solo cambia las horas mostradas, no las marcas de tiempo guardadas."
    ),
    "settings.twelveHour": "12 horas",
    "settings.twentyFourHour": "24 horas",
    "settings.useConnection": "Usar esta conexión",
    "settings.useConnectionShort": "Usar esta",
    "settings.useDefaultModel": "Usar modelo predeterminado",
    "settings.modelExecutionPolicy.title": "Ejecución del modelo",
    "settings.modelExecutionPolicy.description": "Los límites del primer token y de inactividad del flujo se aplican a cada llamada al " +
        "modelo. Desactivado elimina ese límite para modelos locales más lentos. El límite de " +
        "tiempo de solicitud del Asistente en la configuración de IA sigue limitando la solicitud " +
        "completa, incluidos los reintentos. Los reintentos son intentos adicionales después del " +
        "primero; solo se repiten llamadas seguras y pueden generar cargos del proveedor. Un " +
        "Retry-After del proveedor que supere el máximo detiene ese reintento. Cada conexión " +
        "hereda los valores predeterminados hasta que cambies un campo; elige Heredar valor " +
        "predeterminado para restablecerlo.",
    "settings.modelExecutionPolicy.connections": "Excepciones por conexión",
    "settings.modelExecutionPolicy.connectionsHint": "Cambia los valores de una conexión solo si su modelo necesita otros límites. Heredar " +
        "valor predeterminado restablece un campo.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Tiempo hasta el primer token",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Máximo de segundos de espera hasta la primera salida del modelo. Desactivado elimina " +
        "este límite por llamada.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Tiempo de inactividad del flujo",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Máximo de segundos sin actualizaciones del flujo. Desactivado permite pausas de modelos " +
        "locales lentos.",
    "settings.modelExecutionPolicy.maxRetries": "Máximo de reintentos",
    "settings.modelExecutionPolicy.maxRetriesHint": "Intentos adicionales después de la llamada original, de 0 a 5. Solo se reintentan " +
        "llamadas seguras antes de producir salida o efectos; cada intento adicional puede " +
        "generar cargos.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After máximo",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Espera máxima indicada por el proveedor que Warplyn aceptará. Una espera mayor detiene " +
        "ese reintento. La fluctuación del retroceso interno no se configura.",
    "settings.modelExecutionPolicy.inherit": "Heredar valor predeterminado",
    "settings.modelExecutionPolicy.off": "Desactivado",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
} satisfies Partial<Record<MessageId, string>>;

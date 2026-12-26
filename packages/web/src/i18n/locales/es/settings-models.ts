import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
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
    "settings.appModel": "Modelo de la aplicación",
    "settings.appModelHint": "Se usa para funciones de Warplyn como resúmenes y títulos. Si no se establece, Warplyn usa el modelo predeterminado.",
    "settings.useDefaultModel": "Usar modelo predeterminado",
} satisfies Partial<Record<MessageId, string>>;


import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Modellausführung",
    "settings.modelExecutionPolicy.description": "Grenzen für das erste Token und die Stream-Inaktivität gelten pro Modellaufruf. „Aus“ " +
        "deaktiviert die jeweilige Grenze für langsamere lokale Modelle. Das Anfragelimit in den " +
        "Assistant-Einstellungen begrenzt weiterhin die gesamte Anfrage einschließlich " +
        "Wiederholungen. Die Anzahl zählt zusätzliche Versuche nach dem ersten; nur sichere " +
        "Aufrufe werden wiederholt, und weitere Versuche können Providerkosten verursachen. Ein " +
        "Provider-Retry-After über dem Höchstwert beendet diese Wiederholung. Jede Verbindung " +
        "übernimmt die Standards, bis Sie ein Feld überschreiben; „Standard übernehmen“ setzt es " +
        "zurück.",
    "settings.modelExecutionPolicy.connections": "Verbindungsüberschreibungen",
    "settings.modelExecutionPolicy.connectionsHint": "Legen Sie nur dann andere Werte für eine Verbindung fest, wenn ihr Modell andere Grenzen " +
        "benötigt. „Standard übernehmen“ setzt ein Feld zurück.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Zeit bis zum ersten Token",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Maximale Wartezeit in Sekunden bis zur ersten Modellausgabe eines Aufrufs. „Aus“ " +
        "deaktiviert diese Grenze.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Stream-Inaktivitätslimit",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Maximale Pause zwischen Stream-Aktualisierungen in Sekunden. „Aus“ erlaubt langsameren " +
        "Modellen Pausen bei der Ausgabe.",
    "settings.modelExecutionPolicy.maxRetries": "Maximale Wiederholungen",
    "settings.modelExecutionPolicy.maxRetriesHint": "Zusätzliche Versuche nach dem ersten Aufruf, von 0 bis 5. Wiederholt werden nur sichere " +
        "Aufrufe vor Ausgabe oder Effekten; weitere Aufrufe können Providerkosten verursachen.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Maximales Retry-After",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Längste vom Provider angegebene Retry-After-Pause, die Warplyn berücksichtigt. Eine " +
        "längere Pause beendet diese Wiederholung. Der interne Backoff-Jitter bleibt verborgen.",
    "settings.modelExecutionPolicy.inherit": "Standard übernehmen",
    "settings.modelExecutionPolicy.off": "Aus",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "Anwendungsmodell",
    "settings.appModelHint": (
        "Wird für Warplyn-Funktionen wie Zusammenfassungen und Titel verwendet. Wenn nicht festgelegt, verwendet Warply" +
        "n das Standardmodell."
    ),
    "settings.useDefaultModel": "Standardmodell",
} satisfies Partial<Record<MessageId, string>>;


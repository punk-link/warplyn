import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Wykonywanie modeli",
    "settings.modelExecutionPolicy.description": "Limity oczekiwania na pierwszy token i bezczynności strumienia dotyczą każdego wywołania " +
        "modelu. Wyłączenie limitu pozwala wolniejszym modelom lokalnym pracować bez tej granicy. " +
        "Limit czasu żądania Assistant w ustawieniach AI nadal obejmuje całe żądanie wraz z " +
        "ponowieniami. Liczba ponowień oznacza próby po pierwszym wywołaniu; ponawiane są tylko " +
        "bezpieczne wywołania, a dodatkowe próby mogą wiązać się z opłatami dostawcy. Retry-After " +
        "dłuższe niż limit zatrzymuje ponowienie. Każde połączenie dziedziczy ustawienia " +
        "domyślne, dopóki nie zmienisz pola; wybierz Dziedzicz ustawienie domyślne, aby je " +
        "przywrócić.",
    "settings.modelExecutionPolicy.connections": "Ustawienia połączeń",
    "settings.modelExecutionPolicy.connectionsHint": "Ustaw inne limity tylko wtedy, gdy wymaga ich model w danym połączeniu. Dziedzicz " +
        "ustawienie domyślne resetuje jedno pole.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Limit pierwszego tokenu",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Maksymalny czas oczekiwania w sekundach na pierwszą odpowiedź modelu. Wyłączenie usuwa " +
        "ten limit dla wywołania.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Limit bezczynności strumienia",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Maksymalny czas bez aktualizacji strumienia w sekundach. Wyłączenie pozwala wolniejszym " +
        "modelom lokalnym robić przerwy.",
    "settings.modelExecutionPolicy.maxRetries": "Maksymalna liczba ponowień",
    "settings.modelExecutionPolicy.maxRetriesHint": "Dodatkowe próby po pierwszym wywołaniu, od 0 do 5. Ponawiane są tylko bezpieczne " +
        "wywołania przed wynikiem lub skutkami; dodatkowe próby mogą kosztować.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Maksymalny Retry-After",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Najdłuższe oczekiwanie Retry-After dostawcy akceptowane przez Warplyn. Dłuższe " +
        "zatrzymuje ponowienie. Wewnętrzny losowy odstęp pozostaje automatyczny.",
    "settings.modelExecutionPolicy.inherit": "Dziedzicz ustawienie domyślne",
    "settings.modelExecutionPolicy.off": "Wyłączone",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "Model aplikacji",
    "settings.appModelHint": "Używany do funkcji Warplyn, takich jak podsumowania i tytuły. Jeśli nie jest ustawiony, Warplyn używa modelu domyślnego.",
    "settings.useDefaultModel": "Użyj modelu domyślnego",
} satisfies Partial<Record<MessageId, string>>;


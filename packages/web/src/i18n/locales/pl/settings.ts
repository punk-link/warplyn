import type { MessageId } from "../../messages.js";


export const settingsMessages = {
    "settings.about": "O Warplyn",
    "settings.aboutDescription": "Obszar pisania stawiający na pracę lokalną, z asystentem redakcyjnym AI, gdy potrzebujesz pomocy.",
    "settings.activateConnectionShort": "Aktywuj",
    "settings.activeConnection": "Aktywne połączenie",
    "settings.activeConnectionShort": "Aktywne",
    "settings.addApiKey": "Dodaj klucz API",
    "settings.addApiKeyButton": "Dodaj klucz API",
    "settings.addApiKeyHint": (
        "Warplyn weryfikuje klucz i zapisuje go w Menedżerze poświadczeń Windows. Klucz nigdy nie jest wyświetlany ani " +
        "zapisywany w danych Warplyn."
    ),
    "settings.addConnection": "Dodaj połączenie AI",
    "settings.addConnectionButton": "Dodaj połączenie",
    "settings.addCustomProfile": "Dodaj profil",
    "settings.addFavoriteModel": "Dodaj {model} do ulubionych",
    "settings.ai": "Asystent AI",
    "settings.allowNetworkAccess": "Zezwól",
    "settings.animations": "Animacje",
    "settings.animationsHint": (
        "Animuj wskaźniki, wiadomości asystenta i efekty interfejsu. Preferencje ograniczenia ruchu na urządzeniu są na" +
        "dal respektowane."
    ),
    "settings.apiKey": "Klucz API",
    "settings.apiKeyHint": "Wklej klucz dostawcy AI, odśwież listę modeli i wybierz model domyślny.",
    "settings.apiKeyPlaceholder": "Wklej klucz API",
    "settings.appModel": "Model aplikacji",
    "settings.appModelHint": "Używany do funkcji Warplyn, takich jak podsumowania i tytuły. Jeśli nie jest ustawiony, Warplyn używa modelu domyślnego.",
    "settings.appearanceAndLanguage": "Wygląd i język",
    "settings.appearanceHint": "Wybierz wygląd Warplyn. Systemowy podąża za preferencją urządzenia i aktualizuje się, gdy Warplyn jest otwarty.",
    "settings.applyAppearance": "Zastosuj teraz",
    "settings.assistantBehavior": "Edycja i żądania",
    "settings.assistantRequestTimeout": "Limit czasu żądań AI",
    "settings.assistantRequestTimeoutHint": (
        "Zatrzymuje żądania asystenta i bezpośrednie operacje pisania po tym czasie, także ponowienia i wymagane kont" +
        "role. Artykuł pozostaje bez zmian po upływie limitu."
    ),
    "settings.assistantSendMode": "Wysyłaj za pomocą",
    "settings.assistantSendModeHint": "Wybierz, czy Enter wysyła żądanie, czy dodaje nowy wiersz.",
    "settings.backToWorkspace": "Wróć",
    "settings.chooseConnectionMethod": "Jak chcesz podać klucz?",
    "settings.chooseConnectionMethodHint": "Wybierz jedną metodę. Kolejne połączenie możesz dodać później.",
    "settings.chooseModel": "Wybierz model",
    "settings.clearKeyBinding": "Wyczyść",
    "settings.clearModelSearch": "Wyczyść wyszukiwanie modeli",
    "settings.configuredConnections": "Skonfigurowane połączenia",
    "settings.configuredConnectionsHint": (
        "Te ustawienia połączeń są zapisywane lokalnie. Aktywne połączenia udostępniają modele. Klucz nie jest przechow" +
        "ywany ani wyświetlany."
    ),
    "settings.connectionAddFailed": "Nie udało się dodać połączenia AI. Ustawienia nie uległy zmianie. Sprawdź szczegóły i spróbuj ponownie.",
    "settings.connectionHint": "Klucz dostawcy pozostaje prywatny na tym komputerze. Warplyn zapisuje tylko nazwę miejsca jego przechowywania.",
    "settings.connectionName": "Nazwa połączenia",
    "settings.connectionNameHint": "Użyj znajomej nazwy, np. Osobiste AI.",
    "settings.connectionNamePlaceholder": "Na przykład Osobiste AI",
    "settings.connectionRemoveFailed": "Nie udało się usunąć połączenia AI. Nadal jest dostępne w Ustawieniach. Spróbuj ponownie.",
    "settings.connectionUpdateFailed": "Nie udało się zaktualizować połączenia AI. Poprzednie ustawienia nie uległy zmianie. Spróbuj ponownie.",
    "settings.connections": "Połączenia",
    "settings.copyTelemetryIdentifier": "Kopiuj ID",
    "settings.customProfileInvalid": "Wpisz nazwę i nieujemny całkowity limit znaków.",
    "settings.customProfileLimit": "Własny limit znaków",
    "settings.customProfileLimitHint": "Nieujemny limit orientacyjny. Nigdy nie blokuje kopiowania.",
    "settings.customProfileName": "Nazwa własnego profilu",
    "settings.customProfileNameHint": "Lokalna nazwa własnego limitu publikacji.",
    "settings.customProfiles": "Własne profile",
    "settings.customProfilesHint": "Dodaj tyle lokalnych profili limitów znaków, ile potrzebujesz.",
    "settings.daily": "Codziennie",
    "settings.dark": "Ciemny",
    "settings.dateAndTime": "Data i godzina",
    "settings.dateFormat": "Format daty",
    "settings.dateFormatHint": "Zmienia sposób wyświetlania dat w Warplyn. Nie zmienia zapisanych dat ani historii wersji.",
    "settings.dayFirstDots": "DD.MM.RRRR",
    "settings.dayFirstSlash": "DD/MM/RRRR",
    "settings.deactivateConnectionShort": "Dezaktywuj",
    "settings.defaultArticleLanguage": "Domyślny język artykułu",
    "settings.defaultArticleLanguageHint": "Używany w nowych artykułach, gdy samodzielnie nie wybierzesz języka. Istniejące artykuły nie ulegają zmianie.",
    "settings.defaultAssistantEditMode": "Domyślny tryb edycji asystenta",
    "settings.defaultAssistantEditModeHint": (
        "Nowe rozmowy artykułów używają tego trybu; istniejące zachowują swój. Tryb bezpośredni pomija przegl" +
        "ąd propozycji tylko dla zmian, o które wyraźnie prosisz. Inne propozycje nadal wymagają przeglądu."
    ),
    "settings.defaultModel": "Model domyślny",
    "settings.defaultModelHint": "Używany do pracy AI, chyba że zadanie ma własny wybór modelu.",
    "settings.defaultTranslationLanguages": "Domyślne języki tłumaczenia",
    "settings.defaultTranslationLanguagesHint": "Wstępnie wybrane przy rozpoczynaniu tłumaczenia. Możesz zmienić języki docelowe przed generowaniem.",
    "settings.deleteData": "Usuń dane lokalne",
    "settings.deleteLocalData": "Usuń wszystkie dane lokalne",
    "settings.deleteLocalDataFailed": "Nie udało się usunąć danych lokalnych. Nie zgłoszono pełnego usunięcia.",
    "settings.deleteLocalDataHint": (
        "Trwale usuwa artykuły, punkty kontrolne szkiców, zapisane wersje, historię asystenta, dane stylu, us" +
        "tawienia i lokalne kopie zapasowe z folderu danych Warplyn. W oknie potwierdzenia możesz najpierw ut" +
        "worzyć zweryfikowaną kopię."
    ),
    "settings.documentation": "Dokumentacja",
    "settings.downloadUpdate": "Pobierz",
    "settings.environmentName": "Nazwa zmiennej środowiskowej",
    "settings.environmentNameHint": "Nazwa używana przy uruchamianiu usługi lokalnej. Klucz nigdy nie jest wyświetlany.",
    "settings.environmentNamePlaceholder": "Na przykład AI_API_KEY",
    "settings.environmentVariable": "Zmienna środowiskowa",
    "settings.example": "Przykład: {value}",
    "settings.favoriteModels": "Ulubione",
    "settings.general": "Ogólne",
    "settings.general.interfaceLocale.english": "English",
    "settings.includePrereleaseUpdates": "Uwzględniaj wydania wstępne",
    "settings.includePrereleaseUpdatesHint": "Po wyłączeniu Warplyn oferuje tylko stabilne wydania.",
    "settings.interfaceLanguage": "Język interfejsu",
    "settings.interfaceLanguageHint": "Zmienia język elementów sterujących i komunikatów Warplyn. Treść artykułów pozostaje bez zmian.",
    "settings.isoDate": "RRRR-MM-DD",
    "settings.keyBindingCategory.assistant": "Asystent redakcyjny",
    "settings.keyBindingCategory.editing": "Edycja",
    "settings.keyBindingCategory.general": "Ogólne",
    "settings.keyBindingCategory.window": "Okno",
    "settings.keyBindingCategory.workspace": "Panele i widoki",
    "settings.keyBindingConflict": "Najpierw wyczyść go lub zmień.",
    "settings.keyBindingConflictTitle": "Przypisany do",
    "settings.keyBindings": "Skróty klawiaturowe",
    "settings.keyBindingsIntro": (
        "Wybierz skróty używane przez Warplyn na tym komputerze. Zmiany dotyczą przyszłego użycia i nigdy nie" +
        " zmieniają artykułu."
    ),
    "settings.languageDefaults": "Domyślne języki",
    "settings.light": "Jasny",
    "settings.loading": "Wczytywanie ustawień…",
    "settings.loadingFailed": "Nie udało się wczytać Ustawień. Zapisane ustawienia nie uległy zmianie. Odśwież i spróbuj ponownie.",
    "settings.localTimeZone": "czas lokalny",
    "settings.managedCredential": "Zarządzane poświadczenie",
    "settings.mitLicense": "Licencja MIT",
    "settings.model": "Model",
    "settings.modelHint": "Sprawdź połączenie, a następnie odśwież dostępne modele przed wyborem.",
    "settings.modelSaveFailed": "Nie udało się zapisać preferencji modeli. Poprzednie ustawienia nie uległy zmianie. Spróbuj ponownie.",
    "settings.modelVendor.openai": "OpenAI",
    "settings.modelVendor.other": "Inne",
    "settings.modelVendorFilters": "Filtruj modele według dostawcy",
    "settings.models": "Modele",
    "settings.modelsLoadFailed": "Nie udało się wczytać dostępnych modeli. Ustawienia nie uległy zmianie. Spróbuj ponownie.",
    "settings.monthFirstSlash": "MM/DD/RRRR",
    "settings.navigation": "Nawigacja ustawień",
    "settings.noMatchingModels": "Żaden model nie pasuje do tego filtra.",
    "settings.noModels": "Brak dostępnych modeli",
    "settings.off": "Wyłączone",
    "settings.on": "Włączone",
    "settings.openQuickStart": "Otwórz szybki start",
    "settings.preferredAppearance": "Preferowany wygląd",
    "settings.privacyAndDiagnostics": "Prywatność i diagnostyka",
    "settings.profileCharacters": "{label}: {count} znaków",
    "settings.projectResources": "Zasoby projektu",
    "settings.provider": "Dostawca",
    "settings.provider.anthropic": "Anthropic",
    "settings.provider.deepseek": "DeepSeek",
    "settings.provider.google": "Google Gemini API",
    "settings.provider.openai": "OpenAI",
    "settings.provider.opencode": "OpenCode Zen",
    "settings.provider.xai": "xAI Grok",
    "settings.providerHint": "Wybierz usługę, która wydała ten klucz API.",
    "settings.proposalDiffStripes": "Pasiate zmiany w propozycji",
    "settings.proposalDiffStripesHint": "Używaj ukośnych wzorów, aby odróżnić tekst oryginalny od proponowanego.",
    "settings.providerLimitations": (
        "Dostępne działania redakcyjne zależą od wybranego modelu. Weryfikacja faktów ze źródłami, dane strukturalne i " +
        "ustawienia rozumowania mogą być niedostępne."
    ),
    "settings.providers": "Dostawcy",
    "settings.publishing": "Publikacja",
    "settings.publishingProfile": "Profil limitu znaków",
    "settings.publishingProfileHint": "Pokazuje, kiedy tekst zbliża się do tej długości. Limit jest wskazówką i nigdy nie blokuje kopiowania.",
    "settings.publishingProfileNote": (
        "Ten profil jest używany przez pasek stanu artykułu i opcję kopiowania. Edytowalne własne profile roz" +
        "winą te podstawy."
    ),
    "settings.publishingProfiles": "Profile publikacji",
    "settings.publishingSaveFailed": "Nie udało się zapisać ustawień publikacji. Poprzednie ustawienia nie uległy zmianie. Spróbuj ponownie.",
    "settings.quickStart": "Szybki start",
    "settings.quickStartHint": "Sprawdź, jak działają artykuły, asystent i klucze modeli.",
    "settings.reasoningEffort": "Poziom rozumowania",
    "settings.reasoningEffortHint": "Określa nakład pracy modelu przed odpowiedzią. Wyższe poziomy mogą trwać dłużej.",
    "settings.reasoningHigh": "Wysoki",
    "settings.reasoningLow": "Niski",
    "settings.reasoningMedium": "Średni",
    "settings.recordKeyBinding": "Nagraj skrót dla {command}",
    "settings.recordingKeyBinding": "Naciśnij skrót…",
    "settings.refreshModels": "Odśwież modele",
    "settings.remove": "Usuń",
    "settings.removeConnection": "Usuń połączenie",
    "settings.removeConnectionDescription": "Usuwa {connectionName} z Warplyn. Nie usuwa zmiennej środowiskowej ani jej klucza z komputera.",
    "settings.removeConnectionShort": "Usuń",
    "settings.removeConnectionTitle": "Usunąć połączenie AI?",
    "settings.removeCustomDefaultDescription": "Usunąć <profile>{name}</profile>? Domyślny profil publikacji wróci do wartości Domyślny.",
    "settings.removeCustomProfile": "Usuń {name}",
    "settings.removeCustomProfileDescription": "Usunąć <profile>{name}</profile> z lokalnych profili publikacji?",
    "settings.removeCustomProfileTitle": "Usunąć własny profil?",
    "settings.removeFavoriteModel": "Usuń {model} z ulubionych",
    "settings.renameConnection": "Zmień nazwę połączenia",
    "settings.renameConnectionHint": "Wybierz lokalną nazwę dla tego połączenia.",
    "settings.renameConnectionShort": "Zmień nazwę",
    "settings.renameConnectionTitle": "Zmień nazwę połączenia AI",
    "settings.reportProblem": "Zgłoś problem",
    "settings.requestTimeoutMinutes": "{minutes, plural, one {# minuta} few {# minuty} other {# minut}}",
    "settings.requestTimeoutUnlimited": "Bez limitu",
    "settings.resetDateFormat": "Użyj systemowego formatu daty",
    "settings.resetKeyBinding": "Przywróć domyślny",
    "settings.resetTimeFormat": "Użyj systemowego formatu godziny",
    "settings.resetTimeZone": "Użyj systemowej strefy czasowej",
    "settings.retry": "Ponów",
    "settings.saveConnectionName": "Zapisz",
    "settings.saveCustomProfile": "Zapisz profil",
    "settings.saveFailed": "Nie udało się zapisać Ustawień. Poprzednie ustawienia nie uległy zmianie. Spróbuj ponownie.",
    "settings.saved": "Zapisano",
    "settings.saving": "Zapisywanie…",
    "settings.searchModels": "Szukaj modeli",
    "settings.securityUpdate": "Aktualizacja zabezpieczeń",
    "settings.sendWithCtrlEnter": "Ctrl + Enter",
    "settings.sendWithEnter": "Enter",
    "settings.showExecutionProgress": "Pokaż postęp wykonywania",
    "settings.showExecutionProgressHint": "Pokaż obecną czynność i zwijany dziennik aktywności w czacie asystenta.",
    "settings.sourceCode": "Kod źródłowy",
    "settings.specificModelHint": "Pozostaw Użyj modelu domyślnego, chyba że zadanie wymaga innego modelu.",
    "settings.specificModels": "Modele do konkretnych zadań",
    "settings.specificModelsHint": "Wybierz model dla zadania lub użyj modelu domyślnego. Dotyczy tylko przyszłych żądań AI.",
    "settings.spelling": "Pisownia",
    "settings.system": "Systemowy",
    "settings.systemDateFormat": "Systemowy format daty ({value})",
    "settings.systemTimeFormat": "Systemowy format godziny ({value})",
    "settings.systemTimeZone": "Systemowa strefa czasowa {timeZone}",
    "settings.telemetry": "Udostępniaj dane diagnostyczne i dane użycia",
    "settings.telemetryDetails": "Szczegóły telemetrii",
    "settings.telemetryDisclosure": (
        "Telemetria jest domyślnie wyłączona. Włącz udostępnianie, aby pomóc nam zrozumieć Twoje doświadczeni" +
        "a i ulepszać Warplyn. Możesz je wyłączyć w każdej chwili; zatrzyma to dalsze zbieranie danych, ale n" +
        "ie wycofa już wysłanych."
    ),
    "settings.telemetryHint": (
        "Pomóż ulepszać Warplyn, wysyłając do PostHog pseudonimowe zdarzenia niezawodności i użycia. Tekst ar" +
        "tykułów, prompty, odpowiedzi AI i klucze API nigdy nie są uwzględniane."
    ),
    "settings.telemetryIdentifier": "Identyfikator telemetrii",
    "settings.telemetryIdentifierCopied": "Skopiowano identyfikator telemetrii.",
    "settings.telemetryIdentifierHint": (
        "Podaj ten identyfikator przy żądaniu usunięcia danych. Skopiuj go przed wyłączeniem telemetrii, ponieważ wyłąc" +
        "zenie go usuwa."
    ),
    "settings.telemetrySaveFailed": "Nie udało się zapisać tego wyboru. Poprzednie ustawienie pozostaje bez zmian. Spróbuj ponownie.",
    "settings.telemetryUnavailable": "Telemetria jest dostępna tylko w skonfigurowanej, spakowanej aplikacji.",
    "settings.timeFormat": "Format godziny",
    "settings.timeFormatHint": "Zmienia sposób wyświetlania godzin w Warplyn. Nie zmienia zapisanych dat ani historii wersji.",
    "settings.timeZone": "Strefa czasowa",
    "settings.timeZoneHint": (
        "Systemowa strefa czasowa podąża za urządzeniem. Wybierz region, aby zachować jego czas w podróży. Zm" +
        "ienia to tylko wyświetlane godziny, nie zapisane znaczniki czasu."
    ),
    "settings.twelveHour": "12-godzinny",
    "settings.twentyFourHour": "24-godzinny",
    "settings.useConnection": "Użyj tego połączenia",
    "settings.useConnectionShort": "Użyj tego",
    "settings.useDefaultModel": "Użyj modelu domyślnego",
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
} satisfies Partial<Record<MessageId, string>>;

import type { MessageId } from "../../messages.js";


export const settingsMessages = {
    "settings.about": "Informazioni",
    "settings.aboutDescription": "Un'area di scrittura che privilegia i dati locali, con un assistente editoriale IA quando vuoi aiuto.",
    "settings.activateConnectionShort": "Attiva",
    "settings.activeConnection": "Connessione attiva",
    "settings.activeConnectionShort": "Attiva",
    "settings.addApiKey": "Aggiungi una chiave API",
    "settings.addApiKeyButton": "Aggiungi chiave API",
    "settings.addApiKeyHint": (
        "Warplyn verifica la chiave e la salva in Gestione credenziali di Windows. Non viene mai mostrata o s" +
        "alvata nei dati di Warplyn."
    ),
    "settings.addConnection": "Aggiungi connessione IA",
    "settings.addConnectionButton": "Aggiungi connessione",
    "settings.addCustomProfile": "Aggiungi profilo",
    "settings.addFavoriteModel": "Aggiungi {model} ai preferiti",
    "settings.ai": "Assistente IA",
    "settings.allowNetworkAccess": "Consenti",
    "settings.animations": "Animazioni",
    "settings.animationsHint": (
        "Anima indicatori, messaggi dell'assistente ed effetti dell'interfaccia. Le preferenze del dispositivo per il m" +
        "ovimento ridotto restano applicate."
    ),
    "settings.apiKey": "Chiave API",
    "settings.apiKeyHint": "Incolla la chiave del provider IA, aggiorna l’elenco dei modelli e scegli quello predefinito.",
    "settings.apiKeyPlaceholder": "Incolla la chiave API",
    "settings.appModel": "Modello dell'app",
    "settings.appModelHint": "Usato per funzioni di Warplyn come riepiloghi e titoli. Se non impostato, Warplyn usa il modello predefinito.",
    "settings.appearanceAndLanguage": "Aspetto e lingua",
    "settings.appearanceHint": "Scegli l'aspetto di Warplyn. Sistema segue la preferenza del dispositivo e si aggiorna mentre Warplyn è aperto.",
    "settings.applyAppearance": "Applica ora",
    "settings.assistantBehavior": "Modifica e richieste",
    "settings.assistantRequestTimeout": "Limite di tempo delle richieste IA",
    "settings.assistantRequestTimeoutHint": (
        "Interrompe le richieste dell'assistente e le operazioni di scrittura dirette dopo questo tempo, inclusi i tent" +
        "ativi ripetuti e le verifiche necessarie. L'articolo resta invariato se scade il tempo."
    ),
    "settings.assistantSendMode": "Invia con",
    "settings.assistantSendModeHint": "Scegli se Invio invia la richiesta o aggiunge una nuova riga.",
    "settings.backToWorkspace": "Indietro",
    "settings.chooseConnectionMethod": "Come vuoi fornire la chiave?",
    "settings.chooseConnectionMethodHint": "Scegli un metodo. Puoi aggiungere un'altra connessione più tardi.",
    "settings.chooseModel": "Scegli un modello",
    "settings.clearKeyBinding": "Cancella",
    "settings.clearModelSearch": "Cancella ricerca modelli",
    "settings.configuredConnections": "Connessioni configurate",
    "settings.configuredConnectionsHint": (
        "Queste impostazioni vengono salvate in locale. Le connessioni attive forniscono modelli. La chiave non viene s" +
        "alvata o mostrata."
    ),
    "settings.connectionAddFailed": "Impossibile aggiungere questa connessione IA. Le Impostazioni non sono cambiate. Controlla i dettagli e riprova.",
    "settings.connectionHint": "La chiave del provider resta privata su questo computer. Warplyn salva solo il nome della posizione in cui è conservata.",
    "settings.connectionName": "Nome della connessione",
    "settings.connectionNameHint": "Usa un nome riconoscibile, come IA personale.",
    "settings.connectionNamePlaceholder": "Ad esempio, IA personale",
    "settings.connectionRemoveFailed": "Impossibile rimuovere questa connessione IA. È ancora disponibile nelle Impostazioni. Riprova.",
    "settings.connectionUpdateFailed": "Impossibile aggiornare questa connessione IA. Le Impostazioni precedenti non sono cambiate. Riprova.",
    "settings.connections": "Connessioni",
    "settings.copyTelemetryIdentifier": "Copia ID",
    "settings.customProfileInvalid": "Inserisci un nome e un limite di caratteri intero non negativo.",
    "settings.customProfileLimit": "Limite di caratteri personalizzato",
    "settings.customProfileLimitHint": "Un limite indicativo non negativo. Non blocca mai la copia.",
    "settings.customProfileName": "Nome del profilo personalizzato",
    "settings.customProfileNameHint": "L'etichetta locale per il tuo limite di pubblicazione personalizzato.",
    "settings.customProfiles": "Profili personalizzati",
    "settings.customProfilesHint": "Aggiungi tutti i profili locali di limite di caratteri che ti servono.",
    "settings.daily": "Ogni giorno",
    "settings.dark": "Scuro",
    "settings.dateAndTime": "Data e ora",
    "settings.dateFormat": "Formato della data",
    "settings.dateFormatHint": "Cambia come vengono mostrate le date in Warplyn. Non modifica date salvate o cronologia delle versioni.",
    "settings.dayFirstDots": "GG.MM.AAAA",
    "settings.dayFirstSlash": "GG/MM/AAAA",
    "settings.deactivateConnectionShort": "Disattiva",
    "settings.defaultArticleLanguage": "Lingua predefinita degli articoli",
    "settings.defaultArticleLanguageHint": "Usata per i nuovi articoli quando non scegli una lingua. Gli articoli esistenti non cambiano.",
    "settings.defaultAssistantEditMode": "Modalità di modifica predefinita dell'assistente",
    "settings.defaultAssistantEditModeHint": (
        "Le conversazioni dei nuovi articoli usano questa modalità; quelle esistenti mantengono la propria. L" +
        "a modalità diretta salta la revisione delle proposte solo per modifiche richieste esplicitamente. Le" +
        " altre proposte richiedono comunque revisione."
    ),
    "settings.defaultModel": "Modello predefinito",
    "settings.defaultModelHint": "Usato per il lavoro IA, a meno che un'attività abbia un modello specifico.",
    "settings.defaultTranslationLanguages": "Lingue di traduzione predefinite",
    "settings.defaultTranslationLanguagesHint": "Preselezionate quando inizi una nuova traduzione. Puoi cambiare le destinazioni prima di generare.",
    "settings.deleteData": "Elimina dati locali",
    "settings.deleteLocalData": "Elimina tutti i dati locali",
    "settings.deleteLocalDataFailed": "Impossibile eliminare i dati locali. Nessuna eliminazione completa è stata segnalata.",
    "settings.deleteLocalDataHint": (
        "Elimina definitivamente articoli, checkpoint delle bozze, versioni salvate, cronologia dell'assisten" +
        "te, dati di stile, impostazioni e backup locali nella cartella dati di Warplyn. Nella conferma puoi " +
        "prima creare un backup verificato."
    ),
    "settings.documentation": "Documentazione",
    "settings.downloadUpdate": "Scarica",
    "settings.environmentName": "Nome della variabile d'ambiente",
    "settings.environmentNameHint": "Il nome usato all'avvio del servizio locale. La chiave non viene mai mostrata.",
    "settings.environmentNamePlaceholder": "Ad esempio, AI_API_KEY",
    "settings.environmentVariable": "Variabile d'ambiente",
    "settings.example": "Esempio: {value}",
    "settings.favoriteModels": "Preferiti",
    "settings.general": "Generali",
    "settings.general.interfaceLocale.english": "English",
    "settings.includePrereleaseUpdates": "Includi versioni preliminari",
    "settings.includePrereleaseUpdatesHint": "Se disattivato, Warplyn offre solo versioni stabili.",
    "settings.interfaceLanguage": "Lingua dell'interfaccia",
    "settings.interfaceLanguageHint": "Cambia la lingua dei controlli e dei messaggi di Warplyn. Il contenuto degli articoli resta invariato.",
    "settings.isoDate": "AAAA-MM-GG",
    "settings.keyBindingCategory.assistant": "Assistente editoriale",
    "settings.keyBindingCategory.editing": "Modifica",
    "settings.keyBindingCategory.general": "Generali",
    "settings.keyBindingCategory.window": "Finestra",
    "settings.keyBindingCategory.workspace": "Pannelli e viste",
    "settings.keyBindingConflict": "Prima cancellala o cambiala.",
    "settings.keyBindingConflictTitle": "Assegnata a",
    "settings.keyBindings": "Scorciatoie da tastiera",
    "settings.keyBindingsIntro": (
        "Scegli le scorciatoie usate da Warplyn su questo computer. Le modifiche valgono per l'uso futuro e non alteran" +
        "o mai un articolo."
    ),
    "settings.languageDefaults": "Lingue predefinite",
    "settings.light": "Chiaro",
    "settings.loading": "Caricamento impostazioni…",
    "settings.loadingFailed": "Impossibile caricare le Impostazioni. Quelle salvate non sono cambiate. Aggiorna e riprova.",
    "settings.localTimeZone": "ora locale",
    "settings.managedCredential": "Credenziale gestita",
    "settings.mitLicense": "Licenza MIT",
    "settings.model": "Modello",
    "settings.modelHint": "Verifica una connessione e aggiorna i modelli disponibili prima di sceglierne uno.",
    "settings.modelSaveFailed": "Impossibile salvare le preferenze dei modelli. Le Impostazioni precedenti non sono cambiate. Riprova.",
    "settings.modelVendor.openai": "OpenAI",
    "settings.modelVendor.other": "Altri",
    "settings.modelVendorFilters": "Filtra modelli per fornitore",
    "settings.models": "Modelli",
    "settings.modelsLoadFailed": "Impossibile caricare i modelli disponibili. Le Impostazioni non sono cambiate. Riprova.",
    "settings.monthFirstSlash": "MM/GG/AAAA",
    "settings.navigation": "Navigazione delle impostazioni",
    "settings.noMatchingModels": "Nessun modello corrisponde al filtro.",
    "settings.noModels": "Nessun modello ancora disponibile",
    "settings.off": "Disattivato",
    "settings.on": "Attivo",
    "settings.openQuickStart": "Apri guida rapida",
    "settings.preferredAppearance": "Aspetto preferito",
    "settings.privacyAndDiagnostics": "Privacy e diagnostica",
    "settings.profileCharacters": "{label}: {count} caratteri",
    "settings.projectResources": "Risorse del progetto",
    "settings.provider": "Provider",
    "settings.provider.anthropic": "Anthropic",
    "settings.provider.deepseek": "DeepSeek",
    "settings.provider.google": "Google Gemini API",
    "settings.provider.openai": "OpenAI",
    "settings.provider.opencode": "OpenCode Zen",
    "settings.provider.xai": "xAI Grok",
    "settings.providerHint": "Scegli il servizio che ha emesso questa chiave API.",
    "settings.proposalDiffStripes": "Modifiche proposte a righe",
    "settings.proposalDiffStripesHint": "Usa motivi diagonali per distinguere il testo originale da quello proposto.",
    "settings.providerLimitations": (
        "Le operazioni editoriali disponibili dipendono dal modello selezionato. Verifica dei fatti con fonti" +
        ", output strutturato e controlli di ragionamento potrebbero non essere disponibili."
    ),
    "settings.providers": "Provider",
    "settings.publishing": "Pubblicazione",
    "settings.publishingProfile": "Profilo del limite di caratteri",
    "settings.publishingProfileHint": "Mostra quando il testo si avvicina a questa lunghezza. Il limite è indicativo e non impedisce mai la copia.",
    "settings.publishingProfileNote": (
        "Questo profilo è usato dalla barra di stato dell'articolo e dal controllo Copia. I profili personalizzati modi" +
        "ficabili estenderanno queste basi."
    ),
    "settings.publishingProfiles": "Profili di pubblicazione",
    "settings.publishingSaveFailed": "Impossibile salvare le impostazioni di pubblicazione. Quelle precedenti non sono cambiate. Riprova.",
    "settings.quickStart": "Guida rapida",
    "settings.quickStartHint": "Scopri come funzionano articoli, assistente e chiavi dei modelli.",
    "settings.reasoningEffort": "Livello di ragionamento",
    "settings.reasoningEffortHint": "Controlla quanto lavoro svolge il modello prima di rispondere. Livelli più alti possono richiedere più tempo.",
    "settings.reasoningHigh": "Alto",
    "settings.reasoningLow": "Basso",
    "settings.reasoningMedium": "Medio",
    "settings.recordKeyBinding": "Registra scorciatoia per {command}",
    "settings.recordingKeyBinding": "Premi una scorciatoia…",
    "settings.refreshModels": "Aggiorna modelli",
    "settings.remove": "Rimuovi",
    "settings.removeConnection": "Rimuovi connessione",
    "settings.removeConnectionDescription": "Rimuove {connectionName} da Warplyn. Non rimuove la variabile d'ambiente o la sua chiave dal computer.",
    "settings.removeConnectionShort": "Rimuovi",
    "settings.removeConnectionTitle": "Rimuovere la connessione IA?",
    "settings.removeCustomDefaultDescription": "Rimuovere <profile>{name}</profile>? Il profilo predefinito tornerà a Predefinito.",
    "settings.removeCustomProfile": "Rimuovi {name}",
    "settings.removeCustomProfileDescription": "Rimuovere <profile>{name}</profile> dai profili di pubblicazione locali?",
    "settings.removeCustomProfileTitle": "Rimuovere il profilo personalizzato?",
    "settings.removeFavoriteModel": "Rimuovi {model} dai preferiti",
    "settings.renameConnection": "Rinomina connessione",
    "settings.renameConnectionHint": "Scegli un nome locale per questa connessione.",
    "settings.renameConnectionShort": "Rinomina",
    "settings.renameConnectionTitle": "Rinomina connessione IA",
    "settings.reportProblem": "Segnala un problema",
    "settings.requestTimeoutMinutes": "{minutes, plural, one {# minuto} other {# minuti}}",
    "settings.requestTimeoutUnlimited": "Illimitato",
    "settings.resetDateFormat": "Usa formato data di sistema",
    "settings.resetKeyBinding": "Ripristina predefinita",
    "settings.resetTimeFormat": "Usa formato ora di sistema",
    "settings.resetTimeZone": "Usa fuso orario di sistema",
    "settings.retry": "Riprova",
    "settings.saveConnectionName": "Salva",
    "settings.saveCustomProfile": "Salva profilo",
    "settings.saveFailed": "Impossibile salvare le Impostazioni. Quelle precedenti non sono cambiate. Riprova.",
    "settings.saved": "Salvato",
    "settings.saving": "Salvataggio…",
    "settings.searchModels": "Cerca modelli",
    "settings.securityUpdate": "Aggiornamento di sicurezza",
    "settings.sendWithCtrlEnter": "Ctrl + Invio",
    "settings.sendWithEnter": "Invio",
    "settings.showExecutionProgress": "Mostra avanzamento dell'esecuzione",
    "settings.showExecutionProgressHint": "Mostra l'azione attuale e un registro attività richiudibile nella chat dell'assistente.",
    "settings.sourceCode": "Codice sorgente",
    "settings.specificModelHint": "Lascia Usa modello predefinito, a meno che l'attività richieda un modello diverso.",
    "settings.specificModels": "Modelli per attività specifiche",
    "settings.specificModelsHint": "Scegli un modello per un'attività oppure usa quello predefinito. Vale solo per le richieste IA future.",
    "settings.spelling": "Ortografia",
    "settings.system": "Sistema",
    "settings.systemDateFormat": "Formato data di sistema ({value})",
    "settings.systemTimeFormat": "Formato ora di sistema ({value})",
    "settings.systemTimeZone": "Fuso orario di sistema {timeZone}",
    "settings.telemetry": "Condividi dati diagnostici e di utilizzo",
    "settings.telemetryDetails": "Dettagli della telemetria",
    "settings.telemetryDisclosure": (
        "La telemetria è disattivata per impostazione predefinita. Attiva la condivisione per aiutarci a capi" +
        "re la tua esperienza e migliorare Warplyn. Puoi disattivarla in qualsiasi momento; questo ferma la r" +
        "accolta futura ma non ritira i dati già inviati."
    ),
    "settings.telemetryHint": (
        "Aiutaci a migliorare Warplyn inviando a PostHog eventi pseudonimi di affidabilità e utilizzo. Testi " +
        "degli articoli, prompt, risposte IA e chiavi API non sono mai inclusi."
    ),
    "settings.telemetryIdentifier": "ID telemetria",
    "settings.telemetryIdentifierCopied": "ID telemetria copiato.",
    "settings.telemetryIdentifierHint": (
        "Includi questo ID quando chiedi la cancellazione. Copialo prima di disattivare la telemetria, perché la disatt" +
        "ivazione lo elimina."
    ),
    "settings.telemetrySaveFailed": "Impossibile salvare questa scelta. L'impostazione precedente resta invariata. Riprova.",
    "settings.telemetryUnavailable": "La telemetria è disponibile solo in un'app pacchettizzata e configurata.",
    "settings.timeFormat": "Formato dell'ora",
    "settings.timeFormatHint": "Cambia come vengono mostrate le ore in Warplyn. Non modifica date salvate o cronologia delle versioni.",
    "settings.timeZone": "Fuso orario",
    "settings.timeZoneHint": (
        "Il fuso orario di sistema segue questo dispositivo. Scegli una regione per mantenerne l'ora quando v" +
        "iaggi. Cambiano solo le ore mostrate, non i timestamp salvati."
    ),
    "settings.twelveHour": "12 ore",
    "settings.twentyFourHour": "24 ore",
    "settings.useConnection": "Usa questa connessione",
    "settings.useConnectionShort": "Usa questa",
    "settings.useDefaultModel": "Usa modello predefinito",
    "settings.modelExecutionPolicy.title": "Esecuzione del modello",
    "settings.modelExecutionPolicy.description": "I limiti per il primo token e per l'inattività dello stream si applicano a ogni chiamata " +
        "al modello. Disattivato rimuove quel limite per i modelli locali più lenti. Il limite di " +
        "durata della richiesta dell'Assistant nelle impostazioni AI continua a valere per " +
        "l'intera richiesta, inclusi i nuovi tentativi. Il numero indica i tentativi aggiuntivi " +
        "dopo il primo; si ripetono solo le chiamate sicure e i tentativi possono comportare " +
        "costi. Un Retry-After del provider oltre il massimo interrompe quel tentativo. Ogni " +
        "connessione eredita i valori predefiniti finché non ne sovrascrivi uno; scegli Eredita " +
        "valore predefinito per ripristinarlo.",
    "settings.modelExecutionPolicy.connections": "Eccezioni per connessione",
    "settings.modelExecutionPolicy.connectionsHint": "Imposta limiti diversi solo se il modello di una connessione ne ha bisogno. Eredita " +
        "valore predefinito ripristina il singolo campo.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "Attesa del primo token",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Secondi massimi da attendere prima del primo output del modello. Disattivato rimuove " +
        "questo limite per chiamata.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Timeout di inattività dello stream",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Secondi massimi tra gli aggiornamenti dello stream. Disattivato consente pause durante " +
        "la generazione con modelli locali lenti.",
    "settings.modelExecutionPolicy.maxRetries": "Tentativi massimi",
    "settings.modelExecutionPolicy.maxRetriesHint": "Tentativi aggiuntivi dopo la chiamata iniziale, da 0 a 5. Si ripetono solo chiamate " +
        "sicure prima di output o effetti; i tentativi aggiuntivi possono comportare costi.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After massimo",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Attesa massima Retry-After del provider accettata da Warplyn. Un'attesa maggiore " +
        "interrompe quel tentativo. La variazione del ritardo interno resta automatica.",
    "settings.modelExecutionPolicy.inherit": "Eredita valore predefinito",
    "settings.modelExecutionPolicy.off": "Disattivato",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
} satisfies Partial<Record<MessageId, string>>;

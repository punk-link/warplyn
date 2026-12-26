import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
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
    "settings.appModel": "Modello dell'app",
    "settings.appModelHint": "Usato per funzioni di Warplyn come riepiloghi e titoli. Se non impostato, Warplyn usa il modello predefinito.",
    "settings.useDefaultModel": "Usa modello predefinito",
} satisfies Partial<Record<MessageId, string>>;


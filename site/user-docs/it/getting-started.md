---
description: "Installa Warplyn, collega l'assistenza IA facoltativa e valuta la prima proposta di modifica sul tuo testo."
prev:
  text: "Indice della guida"
  link: "/it/"
next:
  text: "Installare Warplyn"
  link: "/it/installation"
---

# La prima revisione con l'IA

Scegli un brano che hai scritto e un aspetto da migliorare. In Warplyn puoi scrivere anche senza IA. Questa guida mostra come collegare un provider supportato, chiedere una revisione e valutare le modifiche proposte.

## Installa Warplyn

Segui la guida [Installare Warplyn](installation.md) per Windows o Linux. Scarica il programma di installazione dalla pagina ufficiale delle versioni. I programmi di installazione per Windows non sono firmati: leggi le spiegazioni nella guida prima di proseguire dopo un avviso.

## Inizia senza IA {#start-without-ai}

Nella **Biblioteca articoli**, scegli **Nuovo articolo** e incolla un passaggio che hai scritto. Assegna un nome all'*articolo*. Puoi anche [caricare un articolo da un file](article-files.md).

Mentre scrivi, Warplyn aggiorna un punto di ripristino della *bozza*. Scegli **Salva versione** quando vuoi conservare uno stato preciso nella *cronologia delle versioni*. Il punto di ripristino permette di recuperare il lavoro in corso; le *versioni* salvate ti fanno tornare agli stati precedenti. Entrambi funzionano senza collegare l'IA.

## Collega l'assistenza IA facoltativa

Ti servono una connessione Internet e un account con accesso API presso un provider supportato. I costi API possono essere separati dall'abbonamento a una chat. Leggi [Costi dei provider IA](provider-costs.md) prima di inviare richieste.

Apri **Impostazioni** → **Assistente IA**. Scegli **Aggiungi una chiave API**, seleziona il provider, assegna un nome alla connessione e inserisci la chiave API privata fornita dal provider. Aggiorna l'elenco dei modelli disponibili e scegli un **Modello predefinito**. La guida [Provider e modelli IA](providers.md) spiega come verificare la connessione, i requisiti del portachiavi Linux e l'opzione della variabile d'ambiente.

Le richieste all'IA inviano il testo e il contesto necessari al provider scelto, anche se gli articoli sono salvati sul tuo computer. Leggi l'avviso nel campo di inserimento prima di inviare testi riservati.

Se la configurazione non riesce, verifica la connessione e l'accesso API seguendo la guida del provider. Puoi tornare a scrivere mentre risolvi il problema.

## Chiedi una revisione mirata {#ask-for-one-focused-revision}

Apri il tuo *articolo* e seleziona un breve passaggio. Nel campo di inserimento, descrivi cosa vuoi migliorare e cosa deve restare invariato. Per "Il fiume al tramonto", potresti scrivere:

> Migliora il ritmo, mantenendo il punto di vista di Ana e l'atmosfera tranquilla. Non aggiungere nuovi eventi.

Adatta la richiesta al tuo testo e scegli **Invia richiesta editoriale**. Nelle richieste con selezione, Warplyn invia il passaggio selezionato e fino a 500 caratteri prima e dopo, usati solo come contesto in sola lettura. È possibile sostituire solo il passaggio selezionato. Per i dettagli sull'ambito delle richieste e la privacy, consulta [Assistente editoriale](editorial-assistant.md).

Per questa prima sessione non ti servono né un Profilo stile né una *abilità* personalizzata.

## Confronta e decidi

Apri **Revisione della proposta** dal risultato completato. Confronta **Originale** e **Proposto**. Scegli **Accetta** o **Rifiuta** per ogni modifica e, se serve, modifica il testo proposto. Se Warplyn non riesce a suddividere una *proposta* in modo sicuro, esaminala tutta insieme.

Scegli **Applica** dopo aver deciso su ogni modifica. Il testo accettato crea una nuova *versione*. Se rifiuti tutte le modifiche, l'*articolo* resta invariato e non viene creata alcuna *versione*. Aprire una proposta o contrassegnare una decisione, da solo, non modifica il testo.

Per una guida illustrata, segui [Revisionare un articolo con l'IA e verificare ogni modifica](revise-an-article-with-ai.md).

## Conserva il risultato e prova il passaggio successivo

Apri la **Cronologia delle versioni** per esaminare le versioni salvate. Ripristinare una versione precedente ne aggiunge un'altra e conserva la cronologia intermedia. Configura i [backup](backups-and-recovery.md) per proteggere il tuo spazio di lavoro in caso di perdita o guasto del dispositivo.

Se la proposta non rispecchia ciò che volevi, rifiutala o ripeti la richiesta con un'istruzione più precisa. Le richieste fallite o annullate non modificano l'*articolo*. Se una nuova versione rende la proposta obsoleta, chiedine una nuova.

Se ti ritrovi a ripetere le stesse istruzioni, [crea un flusso editoriale personale](personal-editor.md). Parti da una preferenza o da una nota per un passaggio; aggiungi *abilità* riutilizzabili quando una procedura diventa utile per più articoli.

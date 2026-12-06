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

## Collega l'assistenza IA facoltativa {#connect-optional-ai-assistance}

Warplyn è gratuito. Per usare l’IA lo colleghi a un servizio separato, chiamato fornitore. La connessione API permette a Warplyn di chiedergli aiuto direttamente, senza copiare il testo nel suo assistente online. Per queste richieste serve internet.

### Prima connessione a un fornitore IA

Per la prima revisione bastano un fornitore e un modello. I passaggi qui sotto usano OpenAI come esempio concreto; puoi scegliere un altro fornitore compatibile. Lascia Profilo di stile, Abilità e modelli per singole attività a dopo. Non serve programmare né usare il terminale.

1. **Apri un account API.** Se hai già accesso all’API di un fornitore compatibile, usalo. Altrimenti accedi o crea un account sulla [piattaforma API di OpenAI](https://platform.openai.com/). Non servono account su più servizi.
2. **Controlla i costi prima di inviare testo.** Apri la [fatturazione API](https://platform.openai.com/account/billing/overview) e verifica crediti, prezzi attuali ed eventuali requisiti di pagamento. Un abbonamento all’assistente online potrebbe non includere l’API; controlla se il tuo piano offre crediti da attivare. Se disponibile, imposta un piccolo limite di spesa o un avviso. Warplyn non fa rispettare quel limite. Vedi [Costi dei fornitori IA](provider-costs.md).
3. **Crea una chiave API.** Apri [Chiavi API](https://platform.openai.com/api-keys) e creane una. È un codice di accesso privato, non la password dell’account. Copiala per il passaggio successivo. Non incollarla in un articolo o in un messaggio all’assistente.
4. **Collegala in Warplyn.** Apri **Impostazioni** → **Assistente IA** → **Aggiungi una chiave API**. Scegli lo stesso fornitore, assegna un nome alla connessione e inserisci la chiave.
5. **Scegli un primo modello.** Seleziona **Aggiorna modelli**, poi un **Modello predefinito**. Con OpenAI, inizia con **GPT-6 Luna** se compare nell’elenco del tuo account ([dettagli e prezzo attuale](https://developers.openai.com/api/docs/models/gpt-6-luna)). Con un altro fornitore, scegli un modello di testo dal costo simile. Prova una breve revisione prima di pagare per un modello più potente. Disponibilità e operazioni supportate variano in base al modello.

Una chiave API da sola non garantisce che siano attivi la fatturazione o l’accesso a un modello. Se una richiesta non riesce, controlla prima questi due aspetti nell’account del fornitore. Per le verifiche di connessione, il portachiavi Linux e altre opzioni, consulta [Fornitori e modelli IA](providers.md).

Le richieste IA inviano il testo e il contesto necessari al fornitore scelto, anche se gli articoli sono salvati in locale. Leggi l’avviso nel campo di scrittura prima di inviare testi riservati. Puoi continuare a scrivere mentre risolvi eventuali problemi di configurazione.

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

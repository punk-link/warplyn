---
description: "Crea e gestisci abilità riutilizzabili per le tue attività di scrittura e consulta le versioni salvate."
---

# Creare e gestire abilità

Puoi combinare procedure riutilizzabili, indicazioni generali sullo stile e note specifiche per un passaggio in un [flusso editoriale personale](personal-editor.md).

Le *abilità* sono istruzioni riutilizzabili che Warplyn conserva sul tuo dispositivo in formato Markdown. Indicano all’assistente quali funzionalità editoriali usare e in quale ordine. Non aggiungono autorizzazioni né modificano un *articolo*.

## Creare e gestire le tue abilità

Se svolgi spesso la stessa attività, descrivila all’assistente con parole tue e chiedigli di creare un’*abilità*. Indica le regole da seguire o le fonti da consultare. Se un dettaglio mancante potrebbe cambiare l’*abilità*, l’assistente ti farà una breve domanda invece di fare supposizioni.

::: tip Esempio
Per revisionare un testo di narrativa con lo stile di una scena quieta sul fiume, chiedi: «Crea un’*abilità* chiamata “Revisione di narrativa sobria”. Rendi più essenziali le frasi di Ana preservando la sua voce, l’ambientazione sul fiume e gli eventi della scena. Non aggiungere dettagli; segnala invece i passaggi poco chiari». L’assistente potrà riutilizzare queste istruzioni ogni volta che chiedi una revisione di questo tipo.
:::

[![Assistente editoriale di Warplyn con una richiesta di creazione di un’abilità per la revisione di narrativa e Creatore di abilità selezionato.](/images/skill-creator-example.png)](/images/skill-creator-example.png)

*Esempio di richiesta di creazione di un’abilità nel campo di composizione. Collega un provider prima di inviarla.*

Dopo la creazione, l’*abilità* è subito disponibile per le nuove richieste all’assistente. La richiesta di creazione non invia al modello il testo dell’*articolo* e non modifica l’*articolo*, la *bozza*, la *proposta* o una *versione salvata*.

Ogni *abilità* creata ha una cronologia locale e immutabile delle proprie versioni. È separata dalla cronologia delle versioni dell’*articolo*. Puoi anche modificare direttamente il pacchetto Markdown locale. Warplyn aggiorna il catalogo per la richiesta successiva. Rimuovendo il file `SKILL.md`, l’*abilità* scompare dall’elenco delle abilità disponibili.

Chiedi all’assistente di modificare o eliminare un’*abilità* indicandone il nome. L’assistente legge le istruzioni attuali e, prima di salvare le modifiche, controlla se nel frattempo il file è cambiato. Una modifica conserva l’ID dell’*abilità* e aggiunge una nuova versione. L’eliminazione rimuove l’*abilità* dalle nuove richieste, ma ne conserva la cronologia.

Per ripristinare istruzioni precedenti, chiedi all’assistente le versioni di quell’*abilità* e indica quale ripristinare. Il ripristino crea una nuova versione attiva e ne aggiunge un’altra alla cronologia. Puoi ripristinare in questo modo anche un’*abilità* eliminata. Per ripristinare un’*abilità*, invia una richiesta a parte. Se ripristini un checkpoint della conversazione, le *abilità* restano come sono.

---
description: "Überarbeiten Sie einen Artikel in Warplyn mit KI: Formulieren Sie eine gezielte Anfrage, vergleichen Sie Änderungsvorschläge, übernehmen Sie ausgewählte Änderungen und behalten Sie frühere Versionen."
prev:
  text: "Warplyn installieren"
  link: "/de/installation"
next:
  text: "Was Sie von Warplyn erwarten können"
  link: "/de/what-to-expect"
---

# Einen Artikel mit KI überarbeiten und jede Änderung prüfen

Wenn die Handlung einer Szene steht, das Tempo aber noch nicht stimmt, kann Ihnen der redaktionelle Assistent bei der Überarbeitung helfen. Bearbeiten Sie eine Passage oder einen ganzen *Artikel*, vergleichen Sie die vorgeschlagenen Formulierungen und übernehmen Sie nur die Änderungen, die Sie behalten möchten.

Warplyn ist ein quelloffener, lokal ausgerichteter Schreibarbeitsbereich für Windows und Linux. Ihre Texte bleiben auf Ihrem Computer. Für die KI-Unterstützung brauchen Sie eine Internetverbindung und einen API-Schlüssel eines unterstützten Anbieters. Warplyn sendet dem Anbieter den Text und den Kontext, die er für die Anfrage benötigt. Es gelten seine Preise und Datenschutzrichtlinien.

Halte wiederkehrende Hinweise als [Redaktionsnotiz](writing-and-articles.md#editor-notes) an einer Passage fest. Prüfe vor dem Senden **Notizen zu dieser Anfrage**. Allein das Speichern einer Notiz startet keine Anfrage.

## Mit einer gezielten Anfrage beginnen

Öffnen Sie Ihren *Artikel* und wählen Sie die zu überarbeitende Passage aus. Beschreiben Sie im Nachrichtenfeld, was verbessert werden und was erhalten bleiben soll. Zum Beispiel bei der Arbeit an „Der Fluss in der Abenddämmerung“:

> Verbessere den Lesefluss, aber behalte Anas Perspektive und die ruhige Stimmung bei. Füge keine neuen Ereignisse hinzu.

Wählen Sie **Editorial-Anfrage senden**. Warplyn übermittelt die Auswahl zusammen mit bis zu 500 Zeichen davor und danach als schreibgeschützten Kontext. Ersetzt werden kann nur die ausgewählte Passage. Lesen Sie den Hinweis im Nachrichtenfeld, bevor Sie vertraulichen Text senden. Dort steht, welchen Text Warplyn übermittelt. Weitere Informationen finden Sie unter [Redaktioneller Assistent](editorial-assistant.md).

[![Warplyns Nachrichtenfeld mit einer Überarbeitungsanfrage für einen fiktionalen Text.](/images/editorial-assistant-example.png)](/images/editorial-assistant-example.png)

*Beispiel einer Anfrage im Nachrichtenfeld. Der Screenshot zeigt einen früheren Namen der Fähigkeit.*

## Ursprüngliche und vorgeschlagene Formulierungen vergleichen

Wenn die Anfrage abgeschlossen ist, öffnen Sie über die Ergebniskarte die **Vorschlagsprüfung**. Vergleichen Sie **Original** und **Vorschlag** und prüfen Sie, ob Ereignisse, Perspektive und Stimme der Szene erhalten bleiben.

[![Vorschlagsprüfung mit Original- und Vorschlagstext, einzelnen Entscheidungen und Anwenden.](/images/proposal-review.png)](/images/proposal-review.png)

*Beispielprüfung für „Der Fluss in der Abenddämmerung“. Die generierte Formulierung hängt von Ihrer Anfrage und dem Modell ab.*

Wählen Sie für einzelne Änderungen **Annehmen** oder **Ablehnen**. Sie können den Text im Feld **Vorschlag** vor dem Anwenden bearbeiten. Kann Warplyn einen *Vorschlag* nicht sicher aufteilen, erklärt die App, dass Sie ihn als Ganzes prüfen müssen.

## Änderungen anwenden und Verlauf behalten

Wählen Sie **Anwenden**, nachdem Sie über jede Änderung entschieden haben. Warplyn speichert den Text mit den angenommenen Änderungen als neue *Version*. Wenn Sie alle Änderungen ablehnen, bleibt der *Artikel* unverändert und es wird keine *Version* erstellt. Die Entscheidungen allein ändern Ihren Text nicht.

Öffnen Sie den **Versionsverlauf**, um frühere gespeicherte Fassungen anzusehen. Beim Wiederherstellen wird eine weitere *Version* hinzugefügt; der Verlauf dazwischen bleibt erhalten. Unter [Artikel prüfen](reviewing-articles.md) finden Sie Wiederherstellungsoptionen und Informationen zu veralteten *Vorschlägen*.

KI-Überarbeitungen können Ihre Absicht verfehlen oder Details ändern, die Sie erhalten wollten. Prüfen Sie das Ergebnis vor dem Anwenden. Wenn nötig, grenzen Sie die Aufgabe genauer ein. Eine abgebrochene oder fehlgeschlagene Anfrage lässt den *Artikel* unverändert.

## Mit eigenen Texten ausprobieren

[Warplyn herunterladen](https://github.com/punk-link/warplyn/releases/latest), der [Installationsanleitung](installation.md) folgen und einen unterstützten [KI-Anbieter](providers.md) verbinden. Windows-Installationsprogramme sind nicht signiert; die Installationsanleitung erklärt die mögliche Warnung.

Danach können Sie [Hinweise für wiederkehrende Aufgaben speichern](personal-editor.md) oder zu den [Ersten Schritten](getting-started.md) zurückkehren.

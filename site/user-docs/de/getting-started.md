---
description: "Installieren Sie Warplyn, verbinden Sie optionale KI-Unterstützung und prüfen Sie den ersten Änderungsvorschlag an Ihrem eigenen Text."
prev:
  text: "Wegweiser"
  link: "/"
next:
  text: "Warplyn installieren"
  link: "/installation"
---

# Erste hilfreiche Überarbeitung erhalten

Beginnen Sie mit einer Passage, die Sie selbst geschrieben haben, und einem konkreten Verbesserungsziel. Sie können Warplyn auch ohne KI nutzen. Für diese erste redaktionelle Arbeitssitzung verbinden Sie einen unterstützten Anbieter und prüfen einen Änderungsvorschlag.

## Warplyn installieren

Folgen Sie der Anleitung [Warplyn installieren](installation.md) für Windows oder Linux. Laden Sie das Installationsprogramm von der offiziellen Veröffentlichungsseite herunter. Windows-Installationsprogramme sind nicht signiert. Lesen Sie die Erklärung in der Installationsanleitung, bevor Sie trotz einer Warnung fortfahren.

## Ohne KI beginnen {#start-without-ai}

Wählen Sie in der **Artikelbibliothek** **Neuer Artikel** und fügen Sie eine eigene Textpassage ein. Geben Sie dem *Artikel* einen Namen. Sie können auch [einen Artikel aus einer Datei laden](article-files.md).

Während Sie schreiben, speichert Warplyn einen wiederherstellbaren *Entwurf*-Prüfpunkt. Wählen Sie **Fassung speichern**, um einen Stand im *Fassungsverlauf* zu sichern. Prüfpunkt und gespeicherte *Fassung* erfüllen unterschiedliche Aufgaben. Sie können ohne Modellverbindung weiterschreiben.

## Optionale KI-Unterstützung verbinden

Sie benötigen Internetzugang und ein Konto mit API-Zugriff bei einem unterstützten Anbieter. API-Kosten können zusätzlich zu einem Chat-Abo anfallen. Lesen Sie [KI-Anbieterkosten](provider-costs.md), bevor Sie Anfragen senden.

Öffnen Sie **Einstellungen** → **KI-Assistent**. Wählen Sie **API-Schlüssel hinzufügen**, danach Ihren Anbieter. Geben Sie der Verbindung einen Namen und tragen Sie den privaten API-Schlüssel ein, den Sie von diesem Anbieter erhalten haben. Aktualisieren Sie die verfügbaren Modelle und wählen Sie ein **Standardmodell**. Die Anleitung [KI-Anbieter und Modelle](providers.md) erklärt Verbindungstests, Schlüsselringe unter Linux und die Umgebungsvariablen-Option.

Wenn Sie KI-Hilfe anfordern, werden der relevante Text und Kontext an den Anbieter gesendet. Lokale Speicherung macht eine KI-Anfrage nicht lokal. Prüfen Sie vor dem Senden den Hinweis im Eingabefeld auf vertrauliche Inhalte.

Wenn die Einrichtung nicht klappt, prüfen Sie Verbindung und API-Zugriff mithilfe der Anleitung zum Anbieter. Sie können weiterschreiben, während Sie das Problem lösen.

## Eine gezielte Überarbeitung anfordern {#ask-for-one-focused-revision}

Öffnen Sie Ihren *Artikel* und wählen Sie eine kurze Passage aus. Beschreiben Sie im Eingabefeld, was sich verbessern soll und was erhalten bleiben muss. Für „Der Fluss in der Abenddämmerung“ könnten Sie schreiben:

> Verbessere den Lesefluss, aber behalte Anas Perspektive und die ruhige Stimmung bei. Füge keine neuen Ereignisse hinzu.

Passen Sie die Anfrage an Ihren Text an. Wählen Sie **Senden**. Bei einer Anfrage mit Textauswahl übermittelt Warplyn die ausgewählte Passage und bis zu 500 Zeichen auf beiden Seiten als schreibgeschützten Kontext. Ersetzt werden kann nur die ausgewählte Passage. Unter [Redaktioneller Assistent](editorial-assistant.md) finden Sie Informationen zum Anfrageumfang und Datenschutz.

Für diese erste Sitzung benötigen Sie weder ein Style-Profil noch eine eigene *Fähigkeit*.

## Vergleichen und entscheiden

Öffnen Sie beim fertigen Ergebnis die **Vorschlagsprüfung**. Vergleichen Sie **Original** und **Vorschlag**. Wählen Sie für einzelne Änderungen **Annehmen** oder **Ablehnen**. Bearbeiten Sie den vorgeschlagenen Text bei Bedarf. Kann Warplyn einen *Vorschlag* nicht sicher aufteilen, prüfen Sie ihn als Ganzes.

Wählen Sie **Anwenden**, wenn Sie über alle Änderungen entschieden haben. Angenommene Formulierungen werden als neue *Fassung* gespeichert. Wenn Sie alle Änderungen ablehnen, bleibt der *Artikel* unverändert und es entsteht keine neue *Fassung*. Das Öffnen eines Vorschlags oder das Markieren einer Entscheidung allein ändert Ihren Text nicht.

Eine Schritt-für-Schritt-Anleitung mit Screenshots finden Sie unter [Einen Artikel mit KI überarbeiten und jede Änderung prüfen](revise-an-article-with-ai.md).

## Ergebnis sichern und die nächste Passage ausprobieren

Öffnen Sie den **Fassungsverlauf**, um gespeicherte Versionen anzusehen. Beim Wiederherstellen einer früheren Fassung wird eine weitere *Fassung* hinzugefügt; die dazwischenliegenden Fassungen bleiben erhalten. Richten Sie [Sicherungen](backups-and-recovery.md) ein, um Ihre Arbeitsumgebung auch bei einem Geräteausfall zu schützen.

Ein erstes hilfreiches Ergebnis ist eine Änderung, die Sie geprüft und bewusst übernommen haben. Wenn der Vorschlag Ihre Absicht verfehlt, lehnen Sie ihn ab oder fragen Sie mit einer enger gefassten Anweisung erneut. Eine fehlgeschlagene oder abgebrochene Anfrage lässt den *Artikel* unverändert. Wird ein Vorschlag nach einer anderen Fassung veraltet, fordern Sie einen neuen an.

Wenn Sie Anweisungen wiederholt eingeben, [bauen Sie einen persönlichen redaktionellen Ablauf auf](personal-editor.md). Beginnen Sie mit einer Vorliebe oder einer Notiz zu einer Passage. Ergänzen Sie wiederverwendbare *Fähigkeiten*, wenn ein Verfahren für mehrere Artikel nützlich wird.

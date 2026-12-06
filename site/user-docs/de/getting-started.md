---
description: "Installieren Sie Warplyn, verbinden Sie optionale KI-Unterstützung und prüfen Sie den ersten Änderungsvorschlag an Ihrem eigenen Text."
prev:
  text: "Wegweiser"
  link: "/de/"
next:
  text: "Warplyn installieren"
  link: "/de/installation"
---

# Die erste Überarbeitung prüfen

Nehmen Sie eine eigene Textstelle und überlegen Sie, was Sie daran verbessern möchten. Sie können in Warplyn auch ohne KI schreiben. Diese Anleitung zeigt, wie Sie einen unterstützten Anbieter verbinden, eine Überarbeitung anfordern und die Vorschläge prüfen.

## Warplyn installieren

Folgen Sie der Anleitung [Warplyn installieren](installation.md) für Windows oder Linux. Laden Sie das Installationsprogramm von der offiziellen Veröffentlichungsseite herunter. Windows-Installationsprogramme sind nicht signiert. Lesen Sie die Erklärung in der Installationsanleitung, bevor Sie trotz einer Warnung fortfahren.

## Ohne KI beginnen {#start-without-ai}

Wählen Sie in der **Artikelbibliothek** **Neuer Artikel** und fügen Sie eine eigene Textpassage ein. Geben Sie dem *Artikel* einen Namen. Sie können auch [einen Artikel aus einer Datei laden](article-files.md).

Während Sie schreiben, aktualisiert Warplyn einen wiederherstellbaren *Entwurfs*-Checkpoint. Mit **Fassung speichern** halten Sie einen bestimmten Stand im *Fassungsverlauf* fest. Der Checkpoint hilft bei der Wiederherstellung laufender Arbeit, gespeicherte *Fassungen* führen zu früheren Textständen zurück. Beides funktioniert ohne KI-Verbindung.

## Optionale KI-Unterstützung verbinden {#connect-optional-ai-assistance}

Warplyn ist kostenlos. Für KI-Hilfe verbinden Sie die App mit einem separaten KI-Dienst, einem sogenannten Anbieter. Über die API kann Warplyn diesen Dienst direkt um Hilfe bitten, statt dass Sie Text in dessen Online-Assistenten kopieren. Dafür brauchen Sie Internet.

### Zum ersten Mal einen KI-Anbieter verbinden

Für die erste Überarbeitung genügen ein Anbieter und ein Modell. Die folgenden Schritte zeigen den Einstieg mit OpenAI; Sie können auch einen anderen unterstützten Anbieter nutzen. Stilprofil, Fähigkeiten und eigene Modelle für einzelne Aufgaben können warten. Programmieren oder Terminalbefehle sind nicht nötig.

1. **Ein API-Konto öffnen.** Haben Sie bereits API-Zugriff bei einem unterstützten Anbieter, nutzen Sie diesen. Andernfalls melden Sie sich auf der [OpenAI-API-Plattform](https://platform.openai.com/) an oder erstellen dort ein Konto. Mehrere Konten sind nicht nötig.
2. **Vor der ersten Anfrage die Kosten prüfen.** Öffnen Sie die [API-Abrechnung](https://platform.openai.com/account/billing/overview). Prüfen Sie Guthaben, aktuelle Preise und mögliche Zahlungsvoraussetzungen. Ein Abo für den Online-Assistenten deckt API-Nutzung möglicherweise nicht ab; prüfen Sie, ob Ihr Tarif erst zu aktivierende Guthaben bietet. Richten Sie, falls verfügbar, ein kleines Ausgabenlimit oder eine Warnung ein. Warplyn setzt dieses Limit nicht durch. Siehe [KI-Anbieterkosten](provider-costs.md).
3. **Einen API-Schlüssel erstellen.** Öffnen Sie [API-Schlüssel](https://platform.openai.com/api-keys) und erstellen Sie einen Schlüssel. Er ist ein privater Zugangscode, nicht Ihr Kontopasswort. Kopieren Sie ihn für den nächsten Schritt. Fügen Sie ihn nicht in einen Artikel oder eine Nachricht an den Assistenten ein.
4. **Die Verbindung in Warplyn einrichten.** Öffnen Sie **Einstellungen** → **KI-Assistent** → **API-Schlüssel hinzufügen**. Wählen Sie denselben Anbieter, benennen Sie die Verbindung und geben Sie den Schlüssel ein.
5. **Ein erstes Modell wählen.** Wählen Sie **Aktualisieren** und dann ein **Standardmodell**. Bei OpenAI können Sie mit **GPT-6 Luna** beginnen, sofern es in der Liste Ihres Kontos erscheint ([Modelldetails und aktueller Preis](https://developers.openai.com/api/docs/models/gpt-6-luna)). Wählen Sie bei einem anderen Anbieter ein vergleichbar günstiges Textmodell. Probieren Sie eine kurze Überarbeitung, bevor Sie für ein leistungsfähigeres Modell zahlen. Verfügbarkeit und unterstützte Vorgänge hängen vom Modell ab.

Ein API-Schlüssel allein bedeutet nicht, dass Abrechnung und Modellzugriff freigeschaltet sind. Scheitert eine Anfrage, prüfen Sie zuerst beides im Anbieterkonto. Verbindungstests, Linux-Schlüsselringe und weitere Optionen erklärt [KI-Anbieter und Modelle](providers.md).

Bei KI-Anfragen werden der benötigte Text und Kontext an Ihren Anbieter gesendet, obwohl Ihre Artikel lokal liegen. Lesen Sie den Hinweis im Eingabefeld, bevor Sie vertrauliche Texte senden. Während Sie Einrichtungsprobleme klären, können Sie weiterschreiben.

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

Passt der Vorschlag nicht zu Ihrer Absicht, lehnen Sie ihn ab oder stellen Sie die Anfrage mit genaueren Vorgaben erneut. Fehlgeschlagene oder abgebrochene Anfragen verändern den *Artikel* nicht. Wird ein Vorschlag durch eine neue Fassung veraltet, fordern Sie einen neuen an.

Wenn Sie Anweisungen wiederholt eingeben, [bauen Sie einen persönlichen redaktionellen Ablauf auf](personal-editor.md). Beginnen Sie mit einer Vorliebe oder einer Notiz zu einer Passage. Ergänzen Sie wiederverwendbare *Fähigkeiten*, wenn ein Verfahren für mehrere Artikel nützlich wird.

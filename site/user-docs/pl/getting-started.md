---
description: "Zainstaluj Warplyn, opcjonalnie połącz asystę AI i sprawdź pierwszą propozycję zmian we własnym tekście."
prev:
  text: "Spis treści przewodnika"
  link: "/"
next:
  text: "Zainstaluj Warplyn"
  link: "/installation"
---

# Uzyskaj pierwszą przydatną poprawkę

Zacznij od fragmentu, który napisałeś lub napisałaś, i jednej rzeczy, którą chcesz poprawić. W Warplyn możesz pisać bez AI. Podczas pierwszej sesji redakcyjnej połącz obsługiwanego dostawcę i sprawdź jedną propozycję zmian.

## Zainstaluj Warplyn

Wykonaj instrukcje z artykułu [Instalacja Warplyn](installation.md) dla systemu Windows lub Linux. Pobierz instalator z oficjalnej strony wydań. Instalatory Windows nie są podpisane. Zanim zignorujesz ostrzeżenie i przejdziesz dalej, przeczytaj wyjaśnienie w instrukcji instalacji.

## Zacznij bez AI {#start-without-ai}

W **Bibliotece artykułów** wybierz **Nowy artykuł** i wklej własny fragment. Nadaj *artykułowi* nazwę. Możesz też [wczytać artykuł z pliku](article-files.md).

Podczas pisania Warplyn zapisuje odzyskiwalny punkt kontrolny *szkicu*. Wybierz **Zapisz wersję**, aby zachować stan w *historii wersji*. Punkt kontrolny i zapisana *wersja* pełnią różne funkcje. Możesz pisać dalej bez łączenia modelu.

## Opcjonalnie połącz asystę AI

Potrzebujesz dostępu do internetu i konta z dostępem do API u obsługiwanego dostawcy. Opłaty za API mogą być naliczane osobno od abonamentu na czat. Przed wysłaniem próśb przeczytaj [Koszty dostawców AI](provider-costs.md).

Otwórz **Ustawienia** → **Asystent AI**. Wybierz **Dodaj klucz API**, wskaż dostawcę, nazwij połączenie i wpisz prywatny klucz API otrzymany od dostawcy. Odśwież listę dostępnych modeli i wybierz **Model domyślny**. W artykule [Dostawcy i modele AI](providers.md) znajdziesz informacje o sprawdzaniu połączenia, wymaganiach systemowego pęku kluczy w Linuksie i opcji zmiennej środowiskowej.

Gdy prosisz o pomoc AI, odpowiedni tekst i kontekst są wysyłane do dostawcy. Lokalne przechowywanie danych nie oznacza, że żądanie AI jest lokalne. Przed wysłaniem poufnego tekstu przeczytaj komunikat w polu wiadomości.

Jeśli konfiguracja się nie powiedzie, skorzystaj z instrukcji dostawcy, aby sprawdzić połączenie i dostęp do API. Możesz wrócić do pisania, gdy rozwiązujesz problem.

## Poproś o jedną ukierunkowaną poprawkę {#ask-for-one-focused-revision}

Otwórz swój *artykuł* i zaznacz krótki fragment. W polu wiadomości opisz, co poprawić i co zachować. W przypadku tekstu „Rzeka o zmierzchu” możesz napisać:

> Popraw płynność, zachowując punkt widzenia Any i spokojny nastrój. Nie dodawaj nowych wydarzeń.

Dostosuj prośbę do swojego tekstu i wybierz **Wyślij żądanie redakcyjne**. W przypadku prośby dotyczącej zaznaczenia Warplyn dołącza zaznaczony fragment oraz maksymalnie 500 znaków przed nim i po nim jako kontekst tylko do odczytu. Zastąpić można wyłącznie zaznaczony fragment. Informacje o zakresie próśb i prywatności znajdziesz w artykule [Asystent redakcyjny](editorial-assistant.md).

Do pierwszej sesji nie potrzebujesz Profilu stylu ani własnej *umiejętności*.

## Porównaj i zdecyduj

Po zakończeniu prośby otwórz **Przegląd propozycji** w wynikach. Porównaj **Oryginał** i **Propozycję**. Przy każdej zmianie wybierz **Akceptuj** lub **Odrzuć**. W razie potrzeby możesz też edytować proponowany tekst. Jeśli Warplyn nie może bezpiecznie podzielić *propozycji*, sprawdź ją w całości.

Gdy zdecydujesz o każdej zmianie, wybierz **Zastosuj**. Zaakceptowany tekst zostanie zapisany jako nowa *wersja*. Odrzucenie wszystkich zmian pozostawia *artykuł* bez zmian i nie tworzy nowej *wersji*. Samo otwarcie propozycji lub oznaczenie decyzji nie zmienia tekstu.

Instrukcję ze zrzutami ekranu znajdziesz w artykule [Popraw artykuł z pomocą AI i sprawdź każdą zmianę](revise-an-article-with-ai.md).

## Zachowaj wynik i wypróbuj kolejny fragment

Otwórz **Historię wersji**, aby przejrzeć zapisane wersje. Przywrócenie wcześniejszej dodaje kolejną *wersję* i zachowuje historię pomiędzy nimi. Skonfiguruj [kopie zapasowe](backups-and-recovery.md), aby chronić obszar roboczy w razie zgubienia lub awarii urządzenia.

Pierwszym przydatnym wynikiem jest zmiana, którą sprawdzisz i zdecydujesz się zachować. Jeśli propozycja rozmija się z Twoją intencją, odrzuć ją albo ponów prośbę, podając dokładniejszą instrukcję. Nieudane lub anulowane żądanie nie zmienia *artykułu*. Jeśli inna wersja sprawi, że propozycja stanie się nieaktualna, poproś o nową.

Jeśli powtarzasz te same instrukcje, [zbuduj własny sposób pracy redakcyjnej](personal-editor.md). Zacznij od jednej preferencji albo notatki do fragmentu. Dodaj wielokrotnego użytku *umiejętności*, gdy dana procedura przyda się w wielu artykułach.

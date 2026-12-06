---
description: "Zainstaluj Warplyn, opcjonalnie połącz asystę AI i sprawdź pierwszą propozycję zmian we własnym tekście."
prev:
  text: "Spis treści przewodnika"
  link: "/pl/"
next:
  text: "Zainstaluj Warplyn"
  link: "/pl/installation"
---

# Pierwsze poprawki z AI

Wybierz fragment swojego tekstu i jedną rzecz, którą chcesz poprawić. W Warplyn możesz pisać bez AI. Ten poradnik pokazuje, jak połączyć dostawcę, poprosić o poprawki i ocenić propozycje zmian.

## Zainstaluj Warplyn

Wykonaj instrukcje z artykułu [Instalacja Warplyn](installation.md) dla systemu Windows lub Linux. Pobierz instalator z oficjalnej strony wydań. Instalatory Windows nie są podpisane. Zanim zignorujesz ostrzeżenie i przejdziesz dalej, przeczytaj wyjaśnienie w instrukcji instalacji.

## Zacznij bez AI {#start-without-ai}

W **Bibliotece artykułów** wybierz **Nowy artykuł** i wklej własny fragment. Nadaj *artykułowi* nazwę. Możesz też [wczytać artykuł z pliku](article-files.md).

Podczas pisania Warplyn aktualizuje punkt kontrolny *szkicu*, który pozwala odzyskać bieżącą pracę. Wybierz **Zapisz wersję**, aby zachować konkretny stan w *historii wersji*. Punkt kontrolny służy do odzyskiwania pracy w toku, a zapisane *wersje* pozwalają wracać do wcześniejszych tekstów. Obie funkcje działają bez połączenia z AI.

## Opcjonalnie połącz asystę AI {#connect-optional-ai-assistance}

Warplyn jest bezpłatny. Aby korzystać z AI, łączysz go z osobną usługą, czyli dostawcą. Połączenie API pozwala Warplyn prosić tę usługę o pomoc bezpośrednio, bez kopiowania tekstu do asystenta w przeglądarce. Takie zapytania wymagają internetu.

### Pierwsze połączenie z dostawcą AI

Do pierwszej redakcji wystarczą jeden dostawca i jeden model. Poniższe kroki pokazują przykład z OpenAI; możesz wybrać innego obsługiwanego dostawcę. Profil stylu, Umiejętności i modele do poszczególnych zadań zostaw na później. Nie potrzebujesz programowania ani poleceń terminala.

1. **Otwórz konto API.** Jeśli masz już dostęp do API obsługiwanego dostawcy, skorzystaj z niego. W przeciwnym razie zaloguj się lub załóż konto na [platformie API OpenAI](https://platform.openai.com/). Nie musisz zakładać kont w kilku usługach.
2. **Sprawdź opłaty przed wysłaniem tekstu.** Otwórz [rozliczenia API](https://platform.openai.com/account/billing/overview) i sprawdź dostępne środki, aktualne ceny oraz warunki płatności. Abonament na asystenta online może nie obejmować API; sprawdź, czy Twój plan oferuje środki wymagające aktywacji. Jeśli to możliwe, ustaw niewielki limit wydatków lub alert. Warplyn nie egzekwuje tego limitu. Zobacz [Koszty dostawców AI](provider-costs.md).
3. **Utwórz klucz API.** Otwórz [Klucze API](https://platform.openai.com/api-keys) i utwórz klucz. To prywatny kod dostępu, a nie hasło do konta. Skopiuj go do następnego kroku. Nie wklejaj go do artykułu ani wiadomości do asystenta.
4. **Połącz go z Warplyn.** Otwórz **Ustawienia** → **Asystent AI** → **Dodaj klucz API**. Wybierz tego samego dostawcę, nazwij połączenie i wpisz klucz.
5. **Wybierz pierwszy model.** Wybierz **Odśwież modele**, a następnie **Model domyślny**. W OpenAI zacznij od **GPT-6 Luna**, jeśli widzisz go na liście swojego konta ([szczegóły i aktualna cena](https://developers.openai.com/api/docs/models/gpt-6-luna)). U innego dostawcy wybierz model tekstowy o podobnym koszcie. Wypróbuj krótką redakcję, zanim zapłacisz za mocniejszy model. Dostępność i obsługiwane operacje zależą od modelu.

Sam klucz API nie gwarantuje aktywnych rozliczeń ani dostępu do wybranego modelu. Jeśli zapytanie się nie powiedzie, najpierw sprawdź te dwie rzeczy na koncie dostawcy. Testy połączenia, pęk kluczy w Linuksie i inne opcje opisuje [Dostawcy i modele AI](providers.md).

Zapytania AI wysyłają potrzebny tekst i kontekst do wybranego dostawcy, mimo że artykuły są przechowywane lokalnie. Przed wysłaniem poufnego tekstu przeczytaj komunikat w polu wpisywania. Podczas rozwiązywania problemów z konfiguracją możesz dalej pisać.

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

Jeśli propozycja rozmija się z Twoim zamysłem, odrzuć ją lub ponów prośbę z dokładniejszą instrukcją. Nieudane lub anulowane prośby nie zmieniają *artykułu*. Jeśli zapisanie kolejnej wersji sprawi, że propozycja będzie nieaktualna, poproś o nową.

Jeśli powtarzasz te same instrukcje, [zbuduj własny sposób pracy redakcyjnej](personal-editor.md). Zacznij od jednej preferencji albo notatki do fragmentu. Dodaj wielokrotnego użytku *umiejętności*, gdy dana procedura przyda się w wielu artykułach.

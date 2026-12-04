---
description: "Ogranicz koszty edycji z AI dzięki ukierunkowanym prośbom, zwięzłym wskazówkom i sprawdzaniu zużycia u dostawcy."
---

# Ogranicz koszty edycji z AI

Zacznij od jednego fragmentu i jasnego celu redakcyjnego. Krótsza prośba może ograniczyć ilość wysyłanego i otrzymywanego tekstu, a wynik łatwiej będzie sprawdzić. Zachowaj kontekst potrzebny Asystentowi do utrzymania sensu.

## Wybierz fragment wymagający pracy

Przed prośbą o ukierunkowaną poprawkę zaznacz akapit lub scenę. Jeśli żądanie wymaga tekstu *artykułu*, Warplyn wysyła zaznaczenie oraz maksymalnie 500 znaków przed nim i po nim jako kontekst tylko do odczytu. Bez zaznaczenia prośba może obejmować cały *artykuł*. Przed wysłaniem sprawdź pole wiadomości.

Na przykład zaznacz opis rzeki o zmierzchu z punktu widzenia Any i poproś:

> Skróć ten fragment. Zachowaj punkt widzenia Any i spokojny nastrój. Nie dodawaj nowych wydarzeń ani obrazów.

Poproś o sprawdzenie całego *artykułu*, gdy pytanie dotyczy całości, na przykład tego, czy układ rozdziału przygotowuje zakończenie. Dzielenie każdego zadania na drobne prośby może powtarzać ten sam kontekst i zwiększyć łączny koszt.

## Poproś o potrzebny wynik

Podaj jeden jasny cel i ważne ograniczenia. Jeśli prosisz o poradę, poproś o krótką listę najważniejszych uwag zamiast wyczerpującej krytyki. Jeśli prosisz o poprawkę, poleć zmienić tylko to, co służy celowi. Limit słów może wpływać na widoczną odpowiedź, ale nie ogranicza liczby rozliczanych tokenów ani opłat dostawcy.

Sprawdź przydatną *propozycję*, zanim wyślesz kolejną prośbę. Tekst możesz samodzielnie edytować w **Przeglądzie propozycji**. Drobne poprawki ręczne bywają szybsze niż kolejna generacja. Pisanie, edytowanie i zapisywanie *wersji* nie wymaga próśb do AI.

## Zwięźle formułuj wskazówki do wielokrotnego użytku

Użyj [Profilu stylu](style-profile.md), aby opisać swój głos, [umiejętności](skills.md) do powtarzających się zadań, a [notatek redakcyjnych](writing-and-articles.md#editor-notes), by zapisać zamiar dotyczący fragmentu. Usuń powtarzające się lub sprzeczne instrukcje oraz przykłady, które przestały pomagać.

Zapisanie wskazówek pozwala uniknąć ich ponownego wpisywania, ale ich wysłanie nadal może kosztować. Odpowiednie instrukcje i próbki pisania mogą być częścią kontekstu prośby. Zachowaj szczegóły, które poprawiają wyniki. Jeśli skrócisz wskazówki za bardzo, możesz potrzebować kolejnych poprawek.

## Wypróbuj tańszy model do typowych zadań

Do codziennego pisania i poprawiania *artykułów* polecamy zacząć od GPT-6 Luna lub podobnego, niedrogiego, szybkiego i sprawnego modelu od wybranego dostawcy. Oceń wyniki na własnych tekstach.

Porównuj obsługiwane modele na tym samym krótkim fragmencie i z tym samym celem redakcyjnym. Do typowych poprawek zacznij od tańszego modelu. Użyj bardziej zaawansowanego, gdy wymaga tego zadanie lub kolejne próby niwelują oszczędność. Porównuj koszt uzyskania przydatnego wyniku, nie tylko cenę tokena.

Wybieraj modele w artykule [Dostawcy i modele AI](providers.md). **Model aplikacji** wykonuje zadania pomocnicze oddzielnie od **Modelu domyślnego**, więc uwzględnij także jego stawki. Dostępne operacje zależą od modelu. Sama cena nie wskazuje, czy model nadaje się do weryfikacji faktów, tłumaczeń lub złożonych poprawek.

## Sprawdzaj rzeczywiste zużycie u dostawcy

Przed próbami skonfiguruj dostępne u dostawcy limity budżetu i alerty. Wyślij jedną ukierunkowaną prośbę, a następnie sprawdź zużycie na koncie dostawcy. Porównując koszty, uwzględnij wejście, wyjście, rozliczane tokeny rozumowania i opłaty za narzędzia. Dane o zużyciu mogą pojawić się z opóźnieniem. Sprawdź, jak działają limity budżetu dostawcy.

Niektórzy dostawcy oferują zniżki na buforowane dane wejściowe, ale warunki i stawki się różnią. Nie zakładaj, że powtarzane instrukcje są tańsze. Sprawdzaj rejestry zużycia u dostawcy. Warplyn nie pokazuje rachunku od dostawcy ani nie egzekwuje limitów wydatków.

Użyj [przykładu kosztów z datą](choosing-a-writing-workflow.md#a-reproducible-cost-example) jako szablonu obliczeń, a następnie zastąp założenia danymi o własnym użyciu. Podstawy rozliczeń opisuje artykuł [Koszty dostawców AI](provider-costs.md).

## Informacje o cenach

Informacje od dostawców sprawdzono 3 grudnia 2026 r. [Wskazówki OpenAI dotyczące kosztów](https://developers.openai.com/api/docs/guides/production-best-practices) i [dokumentacja cen Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) opisują ceny tokenów i czynniki wpływające na koszt. Zanim założysz, że coś zaoszczędzisz, sprawdź aktualne stawki i zasady rozliczeń dostawcy.

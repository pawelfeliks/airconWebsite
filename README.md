# Strona Klimaczest

Statyczna strona bez bibliotek i bez płatnych usług. Treść jest oddzielona od wyglądu.

| Co zmienić | Gdzie |
| --- | --- |
| Telefon, e-mail, godziny, linki do profili, domena, klucz formularza | `tresc/firma.json` |
| Teksty po polsku, angielsku, niemiecku | `tresc/pl.json`, `tresc/en.json`, `tresc/de.json` |
| Podstrony usług i poradnik (nowa strona to nowy wpis na liście) | `tresc/podstrony.json` |
| Zdjęcia i ich opisy (pierwsze jest na górze strony) | `tresc/zdjecia.json`, pliki w `images/foto/` |
| Wygląd | `css/styl.css` |

Po zmianie uruchom `node scripts/build.mjs`. Skrypt odświeża wszystkie pliki HTML, mapę strony i dane dla Google.
Nie poprawiaj plików HTML ręcznie, bo skrypt je nadpisze.

Podgląd lokalny: `python3 -m http.server 8000`, potem http://localhost:8000

Formularz: gdy `kluczFormularza` jest pusty, otwiera program pocztowy klienta z gotową wiadomością.
Po wpisaniu darmowego klucza z web3forms.com wiadomości przychodzą prosto na e-mail przypisany do klucza.

Nowe zdjęcie: zapisz je jako `images/foto/NUMER-480.webp`, `-960.webp` i `-1600.webp`, a potem dopisz numer i opis w `tresc/zdjecia.json`.

Search Console: wartość `content` z tagu HTML Google wpisz w `tresc/firma.json` jako `kodGoogle`. Metoda z plikiem HTML nie zadziała, bo adresy z `.html` są przekierowywane.

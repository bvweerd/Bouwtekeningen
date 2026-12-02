# Bouwtekeningen

[![CI](https://github.com/bvweerd/Bouwtekeningen/actions/workflows/ci.yml/badge.svg)](https://github.com/bvweerd/Bouwtekeningen/actions/workflows/ci.yml) [![Ko-fi](https://img.shields.io/badge/Ko--fi-steunen-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/bvweerd)

Parametrische bouwtekeningen (2D + 3D) voor eenvoudige houten meubels van
vurenhout (*gran*), ontworpen met de standaardmaten van Zweedse bouwmarkten.

## Meubelconfigurator

Open `configurator/` in de browser. Daar stel je de maten in met schuifjes en krijg je direct:

- **3D-model** met een explosie-schuif, zichtbare schroeven en bouten, en export naar GLB/OBJ/PNG
- **Werktekening A3**: aanzichten met maten, isometrie met positienummers, onderdelen met afkorthoeken en boorgaten, en een stuklijst. Afdrukken of opslaan als PDF.
- **Zaaglijst + zaagplan**, geoptimaliseerd op Zweedse standaardlengtes
- **Inkooplijst**: hout, bevestigingsmiddelen (type, maat, RVS/verzinkt, verpakking) en afwerking (liters)
- **Materiaalbalans**: zaagsnede, afkortverlies, reststukken die je kunt bewaren, en afval. Schuin afgezaagde stukken worden in elkaar gepast. Je kunt je eigen reststukken invoeren; die worden eerst gebruikt.
- **Kostenraming** in SEK met prijzen van **Byggmax** (november 2026), aangevuld met Hornbach en Bauhaus
- **Verkoopprijs (hobby)**: tijdschatting, uurtarief, opslag, slijtage, ondergrens, adviesprijs, en de prijs van een vergelijkbaar product in de winkel
- **Montagestappen + automatische controle**: botsingen, schroeven en bouten, randafstanden, sterkte (doorbuiging) en kantelen

De configuratie staat in de URL, dus een link bewaart precies jouw versie.

### Lokaal starten

```bash
python3 -m http.server 8000     # in de hoofdmap van deze repository
# open http://localhost:8000/configurator/
```

(Een webserver is nodig omdat de configurator de catalogus-YAML inleest.
Online: GitHub Pages publiceert automatisch vanaf de branch `main` (Settings → Pages → Deploy from branch, map `/`): https://bvweerd.github.io/Bouwtekeningen/ )

### Ontwerpen (101)

Alle afmetingen zijn instelbaar, net als (afhankelijk van het ontwerp) de houtmaten, het soort blad (losse planken, zelf verlijmd of plaat), de bevestiging en de afwerking.

| Categorie | Ontwerpen |
|---|---|
| Tuin & terras | Picknicktafel, Klap-picknicktafel (2 banken ↔ tafel), Tuinbank met rugleuning, Loungebank buiten, Hoek-loungebank buiten, Ligbed met verstelbare rug, Boomrondbank (zeshoekig), Schommelbank, Plantenbak / moestuinbak, Bar-/statafel buiten, Tuintafel, Kruk / voetenbank buiten, Tuinbank zonder leuning, Pottafel / planteringsbord, Grilltafel / buitenkeuken-werkblad, Steigerbankje (brygga), Loungestoel (Adirondack-stijl), Kussenkist / tuinkist, Bank met opbergruimte, Laarzen-/schoenenrek buiten, Plantentrap / etagère, Vlonder / tegelvlonder, Fietsenrek, Houtopslag (vedförråd), Pergola, Vogelhuisje / nestkast, Zandbak met zitrand en deksel, Spaljé / plantenscherm, Insectenhotel, Kano-/kajakrek, Tuinhuis (friggebod), Overkapping douglas (carport / berging), Kas (tuinkas) met uitzetramen, Opklapbare wandtafel (balkon), Palletbank (pallet-stijl), Containerberging, Picknicktafel voor kinderen, Hangende schommelbank (zonder frame), Loungetafel buiten, Bankje voor de vuurplaats |
| Woonkamer | Bijzettafel, TV-meubel, Salontafel, Kruk / opstapje, Voetenbank, Plantentafel binnen, Boekenkast, Platenkast (LP's), Dressoir / lage kast met deuren, Haardhoutrek binnen, Ladderrek, Wandplank met consoles, Bijzettafel C-vorm |
| Keuken & eetkamer | Wijnrek, Eettafel, Eetbank, Keukentrolley / kookeiland op wielen, Stoel, Opbergkistje / broodtrommel, Kruidenrek, Keukenwandrek met haken, Snijplank-/pannendekselrek, Dienblad met handgrepen |
| Slaapkamer & kinderkamer | Kindertafel, Nachtkastje, Speelgoedkist, Kledingrek (open garderobe), Bedframe met lattenbodem, Hoofdeinde (sänggavel), Stapelbed / hoogslaper |
| Opbergen | Skirek (vrijstaand), Halbankje met schoenenrek, Vakkenkast / kubuskast, Schoenenkast (open), Opbergkist (schuur/terras), Kapstok met hoedenplank, Ski- en stokkenrek (wand), Laarzen- en handschoendroogrek, Berghok tegen de muur, Berghok breed (4 deuren) |
| Werkplaats | Werkbank, Skiwas-werkbankje, Voorraadstelling (schuur/kelder), Rek voor restmateriaal, Zaagbok / schraag, Gereedschapswand (latwand), Afkortzaagtafel met verlenging |
| Badkamer & sauna | Handdoekenladder, Douchemat / badmat van latten, Saunabank (bovenbank + opstap), Badkamerkrukje / douchebank, Tafel voor de sauna-veranda |
| Deuren & ramen | Binnendeur met kozijn, Buitendeur met kozijn (schuur/berging), Raam met kozijn |
| Seizoen & decoratie | Fotolijst / spiegellijst, Houten kerstboom, Adventskandelaar, Kerststal, Midzomerstang (majstång), Kräftskiva-tafel (extra lang) |

Ontwerpen die op elkaar lijken, delen een familie (bv. tafel, kast, kist, bank, stelling, ladder); varianten met andere standaardmaten staan in `varianten.js`. Gedeelde constructies (blad, deur, raam, dak, deksel, schoor, …) zijn bouwstenen in `configurator/js/bouwstenen/`.

Een nieuw ontwerp toevoegen: zie [docs/plan.md §5](docs/plan.md#5-een-nieuw-ontwerp-toevoegen).

## Documenten

- [docs/plan.md](docs/plan.md): aanpak, techniek, mappenstructuur, nieuw ontwerp toevoegen
- [docs/open_work.md](docs/open_work.md): lopend en open werk
- [docs/ideeen.md](docs/ideeen.md): ideeënlijst (backlog)
- [docs/architectuur-herontwerp.md](docs/architectuur-herontwerp.md): architectuur, refactor en overdracht
- [docs/ergonomie.md](docs/ergonomie.md): standaard zit- en tafelhoogtes
- [docs/verbindingen.md](docs/verbindingen.md): schroeven, bouten, voorboren
- [docs/woordenlijst.md](docs/woordenlijst.md): Nederlands ↔ Zweeds
- [catalogus/](catalogus/): Zweedse houtmaten, bevestigingsmiddelen, afwerkingen (+ prijzen)
- [tools/README.md](tools/README.md): controles en review-gereedschap
- [CLAUDE.md](CLAUDE.md): werkafspraken en ontwerpregels (ook voor AI-agents)

## Galerij en beheer

- **Galerij**: [`galerij/`](galerij/) toont alle ontwerpen met een 3D-beeld, prijs en gewicht.
  Beelden vernieuwen: `node tools/galerij.mjs` (of `node tools/galerij.mjs <id>` voor één ontwerp).
- **Verkoopprijs** (uurtarief, opslag, tijdschatting) is verborgen. Zet hem in je eigen browser aan met
  `configurator/?beheer=aan` (uit: `?beheer=uit`). Dit is geen echte beveiliging: de site is statisch.

## Steunen

Vind je de configurator nuttig? Trakteer op een kop koffie via [Ko-fi](https://ko-fi.com/bvweerd).

## Licentie

© 2026 bvweerd – alle rechten voorbehouden. Gebruik van de configurator en het bouwen van de tekeningen
voor eigen, niet-commercieel gebruik is toegestaan; overnemen, verspreiden of commercieel gebruik niet
zonder schriftelijke toestemming. Zie [LICENSE](LICENSE).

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

### Ontwerpen (89)

Alle afmetingen zijn instelbaar, net als (afhankelijk van het ontwerp) de houtmaten, het soort blad (losse planken, zelf verlijmd of plaat), de bevestiging en de afwerking.

| Categorie | Ontwerpen |
|---|---|
| Tuin & terras | Overkapping douglas (carport / berging, L-vorm), Kas met uitzetramen, Picknicktafel, Tuinbank met rugleuning, Loungebank buiten, Schommelbank, Plantenbak / moestuinbak, Tuinbank zonder leuning, Bar-/statafel buiten, Grilltafel / buitenkeuken-werkblad, Kruk / voetenbank buiten, Pottafel / planteringsbord, Steigerbankje (brygga), Tuintafel, Kussenkist / tuinkist, Bank met opbergruimte, Plantentrap / etagère, Laarzen-/schoenenrek buiten, Vlonder / tegelvlonder, Fietsenrek, Houtopslag (vedförråd), Pergola, Vogelhuisje / nestkast, Insectenhotel, Kano-/kajakrek, Spaljé / plantenscherm, Zandbak met zitrand en deksel, Containerberging, Palletbank (pallet-stijl), Opklapbare wandtafel (balkon), Hangende schommelbank (zonder frame), Picknicktafel voor kinderen, Loungetafel buiten, Bankje voor de vuurplaats |
| Woonkamer | Bijzettafel, TV-meubel, Kruk / opstapje, Plantentafel binnen, Salontafel, Voetenbank, Boekenkast, Dressoir / lage kast met deuren, Platenkast (LP's), Haardhoutrek binnen, Ladderrek, Wandplank met consoles, Bijzettafel C-vorm |
| Keuken & eetkamer | Wijnrek, Eetbank, Eettafel, Keukentrolley / kookeiland op wielen, Opbergkistje / broodtrommel, Keukenwandrek met haken, Kruidenrek, Dienblad met handgrepen, Snijplank-/pannendekselrek |
| Slaapkamer & kinderkamer | Kindertafel, Nachtkastje, Speelgoedkist, Kledingrek (open garderobe), Bedframe met lattenbodem, Hoofdeinde (sänggavel) |
| Opbergen | Halbankje met schoenenrek, Schoenenkast (open), Vakkenkast / kubuskast, Opbergkist (schuur/terras), Berghok tegen de muur, Berghok breed (4 deuren), Laarzen- en handschoendroogrek, Kapstok met hoedenplank, Ski- en stokkenrek (wand) |
| Werkplaats | Werkbank, Skiwas-werkbankje, Rek voor restmateriaal, Voorraadstelling (schuur/kelder), Zaagbok / schraag, Gereedschapswand (latwand), Afkortzaagtafel met verlenging |
| Badkamer & sauna | Handdoekenladder, Douchemat / badmat van latten, Saunabank (bovenbank + opstap), Badkamerkrukje / douchebank, Tafel voor de sauna-veranda |
| Seizoen & decoratie | Adventskandelaar, Kerststal, Midzomerstang (majstång), Fotolijst / spiegellijst, Houten kerstboom, Kräftskiva-tafel (extra lang) |

Ontwerpen die op elkaar lijken delen een familie: tafel (`tafel.js`), kast (`kast.js`), kist (`kist.js`), stelling (`stelling.js`) en ladder (`ladder.js`). Varianten met andere standaardmaten staan in `varianten.js`.

Het blad is een gedeeld onderdeel (`configurator/js/ontwerpen/blad.js`) dat elk nieuw ontwerp kan gebruiken.

Een nieuw ontwerp toevoegen: zie [PLAN.md §5](PLAN.md#5-een-nieuw-ontwerp-toevoegen).

## Documenten

- [PLAN.md](PLAN.md): aanpak, techniek, fasering
- [IDEEEN.md](IDEEEN.md): ideeënlijst met 96 meubels, waarvan 85 in de configurator
- [catalogus/](catalogus/): Zweedse houtmaten, bevestigingsmiddelen, afwerkingen (+ prijzen)
- [docs/ergonomie.md](docs/ergonomie.md): standaard zit- en tafelhoogtes
- [docs/verbindingen.md](docs/verbindingen.md): schroeven, bouten, pocket holes, voorboren
- [docs/woordenlijst.md](docs/woordenlijst.md): Nederlands ↔ Zweeds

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

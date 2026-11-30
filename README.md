# Bouwtekeningen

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
Online kan het via GitHub Pages: Settings → Pages → deploy from branch, map `/`.)

### Ontwerpen

| Ontwerp | Instelbaar |
|---|---|
| Werkbank | L × D × H, overstek, blad (verlijmd/planken/plaat), poten, regels, onderplank |
| Picknicktafel | lengte, bladplanken, tafel- en zithoogte, overstek, hoek van de poten, hout, blad (losse planken of verlijmd) |
| Bijzettafel / salontafel | L × B × H, overstek, blad (verlijmd/planken/plaat), richting van de planken, poten, zarge, onderplank |
| Plantenbak / moestuinbak | L × B, aantal plankrijen, verhoogd op poten (met latten-bodem), planken, palen |
| Wijnrek | flessen per rij, rijen, diepte, staanders, latten |
| Tuinbank met rugleuning | lengte, zithoogte/-diepte, rughoek, rughoogte, armleuningen, planken |
| Loungebank buiten | idem, lager/dieper/schuiner, brede armleuningen |
| TV-meubel | L × D × H, vakken, legplanken, achterwand, plaatmateriaal, poten |
| Schommelbank | banklengte, zitting, rug, hoogte bovenbalk, spreiding poten (A-frame + kettingen) |

Het blad is een gedeeld onderdeel (`configurator/js/ontwerpen/blad.js`) dat elk nieuw ontwerp kan gebruiken.

Een nieuw ontwerp toevoegen: zie [PLAN.md §5](PLAN.md#5-een-nieuw-ontwerp-toevoegen).

## Documenten

- [PLAN.md](PLAN.md): aanpak, techniek, fasering
- [IDEEEN.md](IDEEEN.md): ideeënlijst met 95 meubels (backlog)
- [catalogus/](catalogus/): Zweedse houtmaten, bevestigingsmiddelen, afwerkingen (+ prijzen)
- [docs/ergonomie.md](docs/ergonomie.md): standaard zit- en tafelhoogtes
- [docs/verbindingen.md](docs/verbindingen.md): schroeven, bouten, pocket holes, voorboren
- [docs/woordenlijst.md](docs/woordenlijst.md): Nederlands ↔ Zweeds

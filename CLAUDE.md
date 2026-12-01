# Werkafspraken voor dit project

Bouwtekeningen en een webconfigurator voor eenvoudige meubels van vurenhout, met
standaardmaten van Zweedse bouwmarkten (Byggmax, Bauhaus, Hornbach). Zie
README.md, PLAN.md en IDEEEN.md. Taal van code, UI en documentatie: Nederlands.

## Voorkeuren voor ontwerpen

1. **Massief vuren: planken en balken.** Bouw bij voorkeur van vuren planken,
   regels en balken (planhyvlat, konstruktionsvirke, trall). Plaatmateriaal
   (limfog, multiplex) mag als optie, maar is nooit de standaard, tenzij het
   ontwerp er echt om vraagt (bv. een achterwandje van een la).
   - Bladen en legplanken: losse planken of zelf verlijmde planken (`blad.js`).
   - Kasten: staanders + draaglatten + legplanken (`kast.js`, uitvoering `massief`).
2. **Verzorgde uitstraling.** Het meubel moet eruitzien als iets dat je zou
   willen kopen, niet als een basic doe-het-zelf-frame.
   - Afgewerkte uiteinden: balkkoppen schuin of afgerond, regeluiteinden
     evenwijdig aan schuine palen, stijlen haaks afgezaagd gelijk met de planken.
   - Geen uitstekende stompjes, zwevende delen of onlogische overstekken.
   - Verhoudingen kloppen: plankdiktes, overstekken en spleten consistent.
   - Details die bij het type horen: armleuningen bij een schommelbank,
     liggers in een wijnrek, korbelen bij een A-frame of pergola, plint en
     bovenblad met overstek bij een kast.
3. **Technisch correct.** Elk ontwerp moet echt te bouwen en veilig zijn:
   - Krachtsoverdracht klopt: elk onderdeel is ondersteund en vastgezet,
     belastingen gaan via bouten/schroeven naar de vloer (of ophanging).
   - Geen onmogelijke geometrie: poten staan niet schuin onder de zitting
     door, kettingen gaan niet door planken, delen overlappen niet.
   - Ophanging zoals in de praktijk (schommelbank: kettingen aan het zitframe
     en door de armleuning).
   - Sterkte, doorbuiging, kantelen en randafstanden van bouten/schroeven
     worden automatisch gecontroleerd (`controle.js`, `b.buiging`, `b.kantel`).

## Review bij elk nieuw of gewijzigd ontwerp (verplicht)

1. **Automatische controle**: draai de sweep (alle ontwerpen × willekeurige
   instellingen). Geen excepties; controlefouten alleen bij instellingen
   die het ontwerp zelf al afkeurt met een duidelijke melding.
2. **3D-review**: maak een screenshot van de 3D-weergave (standaard en een
   paar uitersten) en bekijk die kritisch op uiterlijk en logica.
3. **Online vergelijking**: zoek voorbeelden van hetzelfde meubel (Byggmax,
   Bauhaus, IKEA, bouwbeschrijvingen/byggbeskrivning, Pinterest-achtige
   plannen) en vergelijk constructie en uitstraling. Neem gangbare details
   over; wijk alleen bewust af en leg uit waarom.
4. **Tekeningen**: controleer de 2D-tekeningen (aanzichten, maatvoering,
   ballonnen, verborgen lijnen) op leesbaarheid.
5. **UI-test in de browser**: open het ontwerp in de configurator en verander
   de instellingen zoals een gebruiker dat doet (elke keuzelijst, uitersten van
   de schuifjes). De preview mag nooit leeg worden; ongeldige combinaties geven
   een duidelijke melding of worden automatisch aangepast. Geen console-fouten.
6. **Technische review**: loop krachtsoverdracht, bevestiging, stabiliteit en
   bouwvolgorde na alsof je het zelf moet bouwen.

Meld in de samenvatting wat er bij de review is gevonden en aangepast.

## Techniek

- Statische webapp in `configurator/` (ES-modules, three.js en js-yaml via
  importmap). Lokaal: `python3 -m http.server` in de hoofdmap.
- Catalogus (maten, prijzen) in `catalogus/*.yaml`.
- Ontwerpen in `configurator/js/ontwerpen/`; families: tafel, kast, kist,
  stelling, ladder, bank; varianten in `varianten.js`.
- Onderdelen zijn convexe veelhoeken die worden geëxtrudeerd (`b.blok`, `b.deel`).

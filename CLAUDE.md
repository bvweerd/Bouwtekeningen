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
   - Planken die een vlak vullen (blad, legplank, bodem, wand) vullen dat
     vlak helemaal: volle planken en de laatste in de lengte rippen – nooit
     naar beneden afronden zodat er een strook leeg blijft.
   - Een instelling die niet past, wordt bij voorkeur automatisch aangepast
     met een melding (bv. aantal legplanken/deuren begrenzen) in plaats van
     het hele ontwerp af te keuren.

## Review bij elk nieuw of gewijzigd ontwerp (verplicht)

1. **Automatische controle**: draai de sweep (alle ontwerpen × willekeurige
   instellingen). Geen excepties; controlefouten alleen bij instellingen
   die het ontwerp zelf al afkeurt met een duidelijke melding.
2. **3D-review vanuit vier hoeken** (voor, opzij, achter, onder/boven) bij de
   standaardinstelling en een paar uitersten. Kijk als een koper/vakman:
   ontbreekt er iets wat bij dit meubel hoort (invlieggat, ophanglat, overstek,
   afdekrand, greep, scharnierkant)? Lopen planken door tot waar ze moeten
   (legplanken tot de muur, bladen tot de rand)? Liggen delen ergens los of
   steken ze onlogisch uit? Een fout die je ziet is een fout, ook als de
   automatische controle groen is.
3. **Online vergelijking**: zoek voorbeelden van hetzelfde meubel (Byggmax,
   Bauhaus, IKEA, bouwbeschrijvingen/byggbeskrivning, Pinterest-achtige
   plannen) en vergelijk constructie en uitstraling. Neem gangbare details
   over; wijk alleen bewust af en leg uit waarom.
4. **Tekeningen**: controleer de 2D-tekeningen in de UI zelf (niet alleen de
   losse SVG's): aanzichten, maatvoering, ballonnen, leesbaarheid. Elke
   samenstelling die je los in elkaar zet (deur, deksel, legplank met klosjes,
   A-frame, zijframe) krijgt een deeltekening via `b.begin(naam)`/`b.eind()`.
5. **UI-test in de browser**: open het ontwerp in de configurator en verander
   de instellingen zoals een gebruiker dat doet (elke keuzelijst, uitersten van
   de schuifjes). De preview mag nooit leeg worden; ongeldige combinaties geven
   een duidelijke melding of worden automatisch aangepast. Geen console-fouten.
6. **Technische review**: loop krachtsoverdracht, bevestiging, stabiliteit en
   bouwvolgorde na alsof je het zelf moet bouwen.

Meld in de samenvatting wat er bij de review is gevonden en aangepast.

## Werkvolgorde en gereedschap (verplicht)

1. **Feedback eerst als guard** hieronder vastleggen (en nagaan in welke andere ontwerpen hij geldt).
2. **Opbouwen uit bouwstenen** (`configurator/js/bouwstenen/`): `assen` (lokaal u/v/z),
   `paneel` (staande/liggende planken die een vlak exact vullen), `laag` (bodem, legplank, blad,
   zitting, deksel), `hoekklos`, `vastzetten`. Die bevestigen standaard **van binnenuit** met 2
   schroeven per kruising. Nieuwe constructies worden eerst een bouwsteen, niet een losse oplossing
   in één ontwerp. `verbergSchroeven`/`verdubbelSchroeven` zijn alleen een vangnet.
3. **`node tools/review.mjs <id> [--variant "a=1&b=2"]`**: controle + gerichte sweep, 3D vanuit 4
   hoeken, werktekeningen en UI-test (`tools/out/<id>/`). Daarna de beelden zelf bekijken.
4. **`node tools/check.mjs`** (alle ontwerpen, ± 1 min) moet schoon zijn vóór elke commit (draait ook in CI),
   net als `npm run snapshot` (verandert een ontwerp bewust: `npm run snapshot -- --bijwerken` in een eigen commit
   met de veranderde ontwerpen in het bericht) en `npm run typen`;
   bij wijzigingen aan de handleiding ook `node tools/handleidingcheck.mjs`. Bij de
   standaardinstelling telt elke rode melding (ook sterkte/kantelen); in de sweep tellen controlefouten,
   excepties en niet-koopbaar materiaal (doorsnede niet in die houtsoort, artikel niet in de catalogus).
5. Commit + push (branch en `main`); `main` is de live site via GitHub Pages (geen artifact meer bijwerken).

## Guards: lessen uit eerdere feedback (bij elk nieuw ontwerp nalopen)

Elke regel hieronder komt uit feedback van de opdrachtgever. Check ze allemaal
voordat je een ontwerp oplevert; waar mogelijk zijn ze ook geautomatiseerd.

**Constructie en sterkte**
- [auto] Minstens **2 schroeven per kruising** bij planken ≥ 70 mm breed
  (`controle.js` regel 6; `verdubbelSchroeven` zet een tweede schroef ernaast
  waar dat past). Ontwerp zelf al met 2 schroeven; de automaat is een vangnet.
- Schuine delen (rugleuning) niet als poot onder de zitting door laten lopen:
  verticale poot + aparte schuine rugstijl (tuinbank-les).
- Ophanging zoals in de praktijk: kettingen aan het zitframe (oogbout door de
  regel) en dóór de armleuning; achter-oog hoger dan voor (schommelbank-les).
- [auto] **IJzerwaren staan met positie op de tekening** (scharnier, slot, greep, hoekijzer, wiel, haak,
  oogbout, sluiting): altijd via `b.beslag` / `b.hoekijzer` / `b.muuranker` – dan komen ze in 3D, in
  de bestellijst én gemaat op het onderdeel ("hart op 200 / 1116 / 1832 mm"). `b.artikel` alleen voor
  losse waren zonder vaste plek (ketting, dakleer, lijm); de controle keurt ijzerwaren zonder plaats af
  (ijzerwaren-les).
- [auto] **Scharnieren van één deur/deksel/raam liggen op één draaias**: zelfde vlak en op één lijn
  (`draaias`, `pen` bij `b.beslag`). Elk scharnier zit op een klamp/regel: een Z-deur met drie scharnieren
  krijgt drie klampen over de volle breedte (onder, midden, boven) met een schoor tussen elk paar – geen
  losse opvulklosjes (berghokdeur-les).
- [auto] **IJzerwaren liggen helemaal op hout en steken nergens uit**: hoekijzers, scharnierbladen, grepen niet
  naast het meubel in de lucht (berghok-spant, handdoekenladder, containerdeksel). Hoekijzer aan de binnenkant van
  het laatste spant/de laatste regel; muuranker via `b.muuranker` (blad nooit langer dan het deel diep is: anders
  hoekijzer 40). `controle.js` regel 10 keurt beslag buiten de omhulling af (hoekijzer-les).
- **Beide bladen van een scharnier zitten ergens op vast**: het lange blad op de deur (regel/klamp), het korte
  blad op een vast deel van het meubel/hok in hetzelfde vlak – aanslagstijl, hoekplank of tussenstijl naast de
  deur. Een deur loopt dus nooit tot de buitenrand door als daar niets is om het scharnier aan te schroeven
  (berghok-scharnier-les).
- [auto] **Wat open moet, kun je vastpakken**: elke deur, deksel, klep, la of draaiend raam heeft een greep,
  kruk, knop, sluiting of een handgat (greepgat 2× Ø30, ertussen uitzagen) – controle regel 9 (handvat-les).
- **Een deur met slot krijgt een slotkast**: insteekslot (låshus/låskista) als cassette in de slotkant
  van het blad (kast 180 × 16, ± 80 diep, doornde 50 mm; voorplaat ingelaten), krukgat Ø20 dwars door het
  blad, bij buitendeuren een cilindergat 72 mm onder de kruk, en een sluitplaat in de karm met uitsparing
  voor schoot/nachtslot. De slotstijl (of slotklos) is breed genoeg voor de kast (slot-les). Schuren en
  bergingen zonder kozijnslot: overval + hangslot of grendel.
- **Kozijnen zoals in de praktijk** (Nordiska Fönster, Bauhaus ytterdörr, Hus AMA): karm 20 mm kleiner dan het
  gat (± 10 mm voeg, max. 20); kilparen (één van binnen, één van buiten) met de karmskruv er direct naast –
  scharnierkant bij de scharnieren, slotkant ook bij de sluitplaat, > 1200 breed ook boven in het midden; raam op
  bärklossar 75 mm van de hoeken (en onder een middenpost); voeg met drevremsa, binnen dampdicht afkitten (geen
  fogskum); foder dekt karm + voeg; waterslag ≥ 14° afschot en 40 mm voorbij het foder; droppbleck boven
  buitendeur/raam (kozijn-les).
- **Thuis te maken**: alleen materialen en technieken die een doe-het-zelver in een Zweedse bouwmarkt
  kan kopen en met gewoon gereedschap kan verwerken – geen fabrieksvullingen (honingraat), geen frees-
  of persmallen. Vlakke deur: raamwerk + ribben om de ≤ 200 mm onder het hardboard, of bouwmarkt-isolatie
  (EPS-cellplast / PIR 30 mm) tussen ribben om de ≤ 600 mm, verlijmd met opschuimende PU-lijm; de plaat
  moet in het raamwerk passen (≤ 2 mm kier per kant) – vlakke-deur-les.
- Elk plaatsdeel dat een gat nodig heeft (oogbout, kettingdoorvoer, kabelgat)
  krijgt een `b.gat(...)`, zodat het op de tekeningen staat.
- A-frames, hoge stellingen, hoogslapers en stapelbedden: korbelen/schoren in beide richtingen
  (een dicht kopschot telt als schijf in die richting) – hoogslaper-les.
- [auto] **Elk onderdeel zit ergens aan vast** (schroef/bout erdoorheen, verlijmd,
  lijmnaad of muurgat) – ook randplanken, dakplanken over de achterwand,
  hoekstukjes en schoren (insectenhotel-les; `controle.js` regel 7). Randplanken
  die maar half op een regel/klamp vallen: schroefpositie naar de overlap
  schuiven, of de plank met de buurman verlijmen.
- **Daken buiten**: dakleer/shingles op het beschot en een druiprand
  (droppkantsplåt) langs de randen (`druiprand` in `dak.js`); kleine daken
  (vogelhuisje, insectenhotel) een strook dakleer, rondom omgevouwen.
- **Knieruimte onder tafels**: geen dwarsregel halverwege onder het blad. Het
  blad rust op regels bij de poten en een **langsbalk op z'n kant** in het
  midden; schoren lopen naast die balk (picknicktafel-les). Lange tafels
  (overspanning > 1,6 m) krijgen een extra frame in het midden in plaats van
  steeds dikkere planken.
- [auto] **Geen schroefkoppen in zichtvlakken** (bovenkant blad/zitting/
  armleuning/legplank, voorkant rugleuning): schroef van de niet-zichtzijde.
  `verbergSchroeven` in `controle.js` draait schroeven om (van onderaf door de
  regel), zet anders een klos naast de regel, of valt terug op pocket holes.
  Ontwerp liever meteen van onderaf; nieuwe zichtdelen horen in `ZICHT`/`RUG`.
  Schroefpunten blijven ≥ 5 mm onder het zichtvlak.
- [auto] Waar gelijmd wordt, staat dat op de tekening (groene lijmnaad):
  verlijmde panelen (`verlijmd: true` op het deel), verbindingen met "+ lijm"
  in het schroeflabel, en verstek/pen-in-gat via `b.lijmLijn(p1, p2)`. Elke
  `b.lijm += …` hoort bij zo'n zichtbare lijmnaad.

- **Hoekbalkjes i.p.v. zichtbare schroeven of pocket holes**: planken van een zichtzijde (voorkant,
  zijkant, wand, deur) worden van binnenuit door een hoekbalkje, regel of paal geschroefd
  (`paneel`, `hoekklos`). Pocket holes niet meer gebruiken. Balkjes niet zichtbaar op een bodem of
  legplank laten liggen: onderaan liever van onderaf door de regel vastzetten (dressoir-les).
- **Geen schroeven dwars door een hoge regel**: een plank van onderaf vastzetten gaat door een regel van hooguit
  ± 70 mm (schroef ± 100 mm). Bij een hogere regel (45 × 145 onder een zitting) een doorlopend hoekbalkje 45 × 45
  tegen de regel, bovenkant gelijk, en korte schroeven van onderaf door het balkje; boven een poot schuin vanuit de
  poot. Nooit schroeven van 160 mm door een balk om een plank vast te zetten (boomrondbank-hoekbalkje-les).
- **Open kast**: bovenin een voorregel tussen de staanders, gelijk met de voorkant (verstijft het bovenblad, dekt de
  draaglatten af); draaglatten onder legplanken 8 mm terug en voor-onder afgeschuind – nachtkastje-les.
- **Kasten als romp**: zijkant begint even laag als de voorkant (onderregel); bodem en bovenblad
  lopen door; tussen de vakken een dichte tussenwand (geen open gat tussen twee staanders);
  deuren werken bij elk aantal kolommen (dressoir-les).
- **Rugleuning aan de kant waar je rug zit**: bij een boomrondbank zit je met je rug naar de stam, dus de leuning
  staat aan de binnenkant (tegen de boom aan, met behoud van groeiruimte); bij elk ontwerp nagaan waar de zitter
  naar kijkt (boomrondbank-les).
- **Banken**: rugleuning schuin (instelbaar, ± 12°), niet haaks; armleuningkasten lopen tot achter
  door en de zitting/rug zitten ertussen; armleuning en rug met afdekplank (hoekbank-les).

- [auto] **Handleiding laat zien hoe je het maakt**: elke samenstelling (deur, deksel, frame) in deelstappen
  per soort onderdeel, en de ijzerwaren getekend en geteld in een eigen stap (deur ophangen: scharnieren,
  greep, sluiting) – `handleiding.js` doet dit automatisch vanuit `b.begin`/`b.eind` en `b.beslag`; controleer
  het in de tab Handleiding (berghok-handleiding-les).
- [auto] **Handleiding past op de pagina**: niets buiten het blad of het kader van een stap, en niets stil
  weggelaten (lange lijsten lopen door op een volgend blad of krijgen "+ n meer") – `node tools/handleidingcheck.mjs`
  (alle ontwerpen, ± 2 min) na elke wijziging aan `handleiding.js` of aan stappen/samenstellingen (handleiding-past-les).
- **Schuine stukken passen in de hoek**: een schoor zit tussen regel en stijl en is aan elk eind met twee
  zaagsneden afgekort (één langs de regel, één langs de stijl), zodat hij met beide vlakken volledig aanligt –
  geen punt, geen vrij uitstekende neus. Z-deuren daarom met een kader: stijlen aan beide kanten, regels
  ertussen (onder, [midden,] boven), schoren van hoek tot hoek (bouwsteen `schoor`); korbelen haaks op paal én
  balk afgezaagd. Een schoor die breder is dan de balk waar hij tegen zit (onder een tafel): verticale snede over
  de volle balkhoogte + horizontale snede gelijk met de onder-/bovenkant, nooit een punt onder of boven de balk uit
  (`knip` in `bouwstenen/basis.js`; kraftskiva-les) (schuine-verbinding-les).

- **Wanden zijn dicht tot onder het deksel of dak**: loopt de bovenkant schuin (lessenaarsdak, schuin deksel), dan
  loopt de bovenste wandplank schuin gezaagd mee, evenwijdig aan het deksel – geen open driehoek opzij en geen open
  strook achter. Ventilatie komt uit de spleten tussen de latten, niet uit een gat onder het deksel
  (containerberging-les).

- **Plantenbakken krijgen een voering**: EPDM uit één stuk, hoeken gevouwen (niet geknipt), overlengte over de
  bovenkant van de wand en daar vastgezet met dakleernagels om de 150 mm (onder de afdekrand, boven de grondlijn);
  verhoogde bak: bodem + wanden met afwateringsgaatjes, op de grond: alleen de wanden (plantenbak-les).

- **Geen stompjes onder of naast de constructie**: een schuine rugstijl eindigt gelijk met de onderkant van de
  zitregel/zarge (niet 50 mm eronder door); latwerk krijgt een afdeklijst rondom over de latuiteinden; draaiende
  armen ronde koppen om de bout; het bovenblad van een kast steekt ook vóór de opdekdeuren uit. Controleer met
  `node tools/closeup.mjs <id …>` (orthogonale aanzichten, schuine delen donker) – afwerkings-les.
  Draaiende delen (rugregel, steunarm, klaparm) krijgen een ronde kop om de bout met ≥ 4·d hout langs de vezel;
  afschuinen alleen aan de vrije kant (`afschuin: { richting: [0, -1, -1] }` = één hoek); een dak sluit op de nok
  (de ene helft loopt door over de andere); losse bladplanken: een paar mm tekort verdelen over de spleten, nooit
  een strook rippen of een plank laten wegvallen.
- [auto] **Rabat en potdekselwerk werken**: één schroef per stijl in de dikke onderkant, ± 25 mm boven de zichtbare
  onderrand (boven de sponning, dus maar door één plank) – nooit twee naast elkaar of door de overlap; zulke planken
  krijgen `werkt: true` (controle regel 6 slaat ze over). Scharnieren nooit op de schuine kant van rabat: paumelles op
  de kant van de deur of een vlakke klamp (rabat-les).

- **Gebouwen (tuinhuis, friggebod) zoals een timmerman ze bouwt**: poeren onder randbalken, vloerbalken h.o.h. ≤ 600;
  wanden onderregel + stijlen h.o.h. 600 + bovenregel; elke opening hoofdstijl + kreupelstijl en een dubbele overligger
  op zijn kant (raam: borstweringsregel + kortlingen); spanten = twee sparren + bindbalk (geen spatkracht op de wanden);
  liggende gevelplanken geschroefd in het hout dat er echt achter zit; topgevel tot onder de råspont, windveer erover,
  in het overstek een opvulregel; kozijnen uit `kozijn.js` (`bouwDeur`/`bouwRaam` via `verplaatst`), nooit opnieuw
  getekend. Friggebod: ≤ 15 m² en nok ≤ 3,0 m – de standaardinstelling blijft daarbinnen (tuinhuis-les).

**Uitstraling (verzorgd, niet basic)**
- Voorkeur massief vuren (planken en balken), plaatmateriaal alleen als optie.
- Typische details van het meubel horen erbij: liggers in een wijnrek,
  armleuningen bij een schommelbank, invlieggat + ophanglat bij een nestkast,
  afdekrand bij een plantenbak, plint + bovenblad met overstek bij een kast,
  zichtbare haken als de naam "met haken" zegt.
- Afgewerkte uiteinden: balkkoppen schuin/afgerond, regels evenwijdig aan
  schuine palen, stijlen haaks afgezaagd gelijk met de planken.
- **Afgeschuinde hoeken** waar dat mooier is (zoals bij gekochte tuinmeubels):
  uitstekende regel- en balkkoppen aan de onderkant 45° afschuinen, voorkant
  van armleuningen afschuinen (`afschuin: { richting, maat }` op `b.blok`).
  Houd de afschuining kleiner dan de afstand tot boutgaten (≥ 4·d tot de
  kopse kant, wordt gecontroleerd).
- [regel] Planken vullen het vlak helemaal: volle planken, de laatste in de
  lengte rippen (`verdeelPlanken` in `verdeel.js`). Geen legplank die niet tot
  de muur loopt, geen onderplank met gaten (plantentrap-les).
- Aantallen (legplanken, deuren, sporten) worden gelijkmatig verdeeld; één
  legplank komt in het midden.

**Configurator (UI)**
- [auto] De preview wordt nooit leeg en moet bij elke instelling zichtbaar
  veranderen. Past een keuze niet, pas hem dan aan met `b.aangepast(tekst)` –
  dat geeft een gele melding boven de 3D-weergave – of keur af met een rode
  melding; nooit stil terugzetten (berghok-deuren-les).
- Kies grenzen zó dat de keuzes zinvol blijven (bv. deurbreedte 350–1000 mm,
  zodat 3 én 4 deuren op 3 m kunnen).
- Werktekeningen in de UI controleren (niet alleen de losse SVG's): bladen niet
  samengedrukt, kettingen en uitsteeksels binnen het blad.
- Deeltekeningen voor elke samenstelling die je los maakt: deur, deksel,
  legplank met klosjes, A-frame, zijframe (`b.begin(naam)` / `b.eind()`).

**Review**
- 3D vanuit vier hoeken bij standaard én uitersten; elke opmerking van de
  opdrachtgever over één ontwerp ook op alle andere ontwerpen nalopen.
- Online vergelijken met bestaande bouwplannen/producten.

## Techniek

- Statische webapp in `configurator/` (ES-modules, three.js en js-yaml via
  importmap). Lokaal: `python3 -m http.server` in de hoofdmap.
- Catalogus (maten, prijzen) in `catalogus/*.yaml`.
- Ontwerpen in `configurator/js/ontwerpen/`; families: tafel, kast, kist,
  stelling, ladder, bank; varianten in `varianten.js`.
- Onderdelen zijn convexe veelhoeken die worden geëxtrudeerd (`b.blok`, `b.deel`).
- Lagen met één richting (`npm run lagen`): `kern/` (geometrie, importeert niets) → catalogus → model →
  `bouwstenen/` → `ontwerpen/` → analyse (controle, lijsten) → `bereken.js` → uitvoer → app. Geometrie
  (`binnen`, `omhullende`, `knip`, vectoren) altijd uit `kern/geo.js`, nooit een eigen kopie.
- Architectuur wordt herzien in fasen: [docs/architectuur-herontwerp.md](docs/architectuur-herontwerp.md)
  (stand en overdracht in §5 en §9).

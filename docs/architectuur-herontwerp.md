# Architectuur: analyse en herontwerpplan

Status: **fase 0, 1, 2 en spoor B klaar; fase 3 half** (2 december 2026), op branch `architectuur-fase3` (afgetakt
van `architectuur-fase2`, die spoor B en `main` tot en met het tuinhuis bevat). **Verder werken: zie §9.**

## 1. Samenvatting

De pijplijn is goed: `catalogus → ontwerp.bouw(p, b) → model → lijsten/controle → 3D, tekeningen, handleiding`.
De kern is deterministisch, draait zonder DOM in Node, en de sweep (`tools/check.mjs`) is een sterk vangnet.
Een herschrijving is daarom niet nodig. Wel is de code gegroeid sneller dan de structuur:

- **Ontwerpen bouwen het meeste nog met de hand.** Bouwstenen worden nauwelijks gebruikt (`paneel`/`laag` alleen in
  kast en kist), en dezelfde constructies staan er in 5–11 kopieën (Z-deur, schoor/korbeel, dak, schuin vlak).
  `hoekbank.js` heeft zelfs een eigen kopie van de bouwstenen.
- **Het model is een losse verzameling velden zonder vast schema.** Beslag is een nep-onderdeel (`soort: 'bekleding'`,
  24× met de hand weggefilterd). Samenstellingen zijn indexbereiken die breken bij `splice`. Betekenis zit in namen
  en Nederlandse teksten (`/scharnier/`, `ZICHT`-regex, `isControleFout`-regex op meldingen).
- **Controleren en corrigeren lopen door elkaar**: in de Bouwer, in `bereken.js` (kantelen, gewicht) en in
  `controle.js`, dat het model ook nog wijzigt (`verbergSchroeven`).
- **De lagen lopen kris-kras**: `model ↔ beslagvorm` is cyclisch, bouwstenen importeren uit `controle.js` en
  `ontwerpen/`, en vectorwiskunde zit in `model.js`.
- **`app.js` doet alles** (laden, URL, formulier, alle tabs als HTML-strings, downloads, beheer) met globale state.

Het plan is een **reeks kleine, gedragsbehoudende stappen**, elk afzonderlijk te committen en te controleren.

## 2. Bevindingen

### 2.1 Ontwerpen (`configurator/js/ontwerpen/`, ± 600 kB, ± 100 ontwerpen)

| Probleem | Waar | Gevolg |
|---|---|---|
| Monolieten | `overkapping.js` `bouw` ± 730 regels, `kas.js` ± 460, `hoekbank.js` ± 445, `berging.js` ± 370, `kast.js` `bouwMassief` ± 230 | Moeilijk te reviewen. Een les die in één ontwerp wordt geleerd, komt niet in de andere terecht. |
| Z-deur met de hand, 5× | `berging.js:278`, `meubels2.js:201` (bijna letterlijk dezelfde), `kas.js:183`, `overkapping.js:682`, `kozijn.js` (`deurblad` …) | Een guard (scharnieren op één draaias, klampen per scharnier) moet je 5× herstellen. |
| Schoor/korbeel 45°, ± 11× | overkapping, kas, tuin (3×), schommelbank, skistandaard (2×), stapelbed (2×) | Twee soorten bevestiging (schroeven of hoekijzer), en de `knip`-les wordt niet overal toegepast. |
| Schuin vlak `Q(s,x,h)`, 7+× | berging, meubels2 (2×), tuin (2×), tuin2, klein, overkapping | `assen` kent alleen horizontale u/v. |
| Dak (beschot + dakleer + druiprand) | berging, tuin (2×), tuin2, klein, overkapping, kas | Alleen `druiprand` wordt gedeeld. |
| Planken verdelen | `plankjes` in klein, meubels2 en berging, en ± 12× een eigen `Math.ceil(...)` | Er zijn twee functies (`verdeling` en `verdeelPlanken`) met een andere minimumbreedte. |
| Parameterboilerplate | Tabel `MAT`/`bevMat` in ± 20 bestanden, `getal()` 4×, `schroefType` 8× inline | Labels en standaardwaarden lopen uit elkaar. |
| Eigen bouwstenen | `hoekbank.js:87-148` (`vast`, `liggend`, `staand`, `runs`) | Een dubbel van `basis.js`. |
| Ontwerpen in de interne velden van het model | `tafel.js:68`, `tuin2.js:201` (`b.delen.splice`), `stapelbed.js:138`, `blad.js:124` (`b.overig.push`) | Breekt samenstellingen; omzeilt `b.artikel`. |
| Ad-hoc velden | `b.kantel.push`, `b.afgebroken = true` (± 20 bestanden), `b.lijm += n` (23) | Geen API, niet gedocumenteerd. |
| Bibliotheken tussen de ontwerpen | `blad.js`, `bank.js`, `dak.js`, `verdeel.js` | `bouwstenen/basis.js` importeert uit `ontwerpen/`. |
| Register | `index.js` spreidt `Object.values(module)`, `kozijn.js` heeft een speciaal filter nodig, de categorie staat op twee plaatsen | Een geëxporteerde helper wordt per ongeluk een ontwerp. |
| Regels uit CLAUDE.md niet nageleefd | Geen `b.begin` in tafel, tuin, tuin2, klein, wand, werkbank, wijnrek, bedframe, … `melding('info')` in plaats van `aangepast` in plantenbak en stelling | `stelling.js:45` past stil aan bij n > 2. |

### 2.2 Model en pijplijn

- **Bouwer** (`model.js`): de onderdelen zijn platte data (veelhoek × dikte, met de vlakken vooraf berekend). Dat is goed.
  Maar het model is de Bouwer-instantie zelf, en downstream code roept er weer methodes op aan (`verbergSchroeven`
  doet `model.deel()`). Er is geen schema; velden ontstaan met `??=` en worden later bijgeschreven (`pos`, `_bb`).
- **Beslag als `bekleding`-deel**: elke consument moet filteren. Dat gebeurt 24× in 9 modules en in de tools.
- **Samenstellingen** (`bouwGroepen`) zijn indexbereiken in `delen`. Een `splice` (`controle.js:396/402`,
  `tuin2.js:201`) maakt ze ongeldig.
- **Controle verspreid**: in de Bouwer (doorsnede, lengte, `buiging`), in `bereken.js` (zaagplan, kantelen, gewicht
  met een eigen oppervlakteformule) en in `controle.js`. Dat laatste muteert het model ook (`verdubbelSchroeven`,
  `verbergSchroeven`).
- **Betekenis via strings**: `ZICHT`/`RUG`-regex op namen van onderdelen (`controle.js:324`), labelregexen
  (`/scharnier|greep|deur/`), houtdichtheid via een regex op de groepsnaam, en `isControleFout` via een regex op de
  meldingtekst (`tools/lib.mjs:58`).
- **Dubbele geometrie**: `binnen` staat er ± 7×, `bb` ± 6×, en de schroeflengte bij het omdraaien 2×
  (`model.js:336`, `controle.js:363`).
- **Lagen**: `model ↔ beslagvorm` is cyclisch. `bouwstenen/basis.js` en 4 ontwerpen importeren `binnen` uit
  `controle.js`.

### 2.3 Uitvoer en UI

- `tekening2d.js` en `handleiding.js` werken op het hele `res`. Layoutconstanten staan inline. `esc`/`f`/`txt`
  zijn gedupliceerd. Er is verborgen state: de valuta is een globale variabele, `new Date()` staat in het
  titelblok, en `clipNr` en `tekenVolgorde.cycli` zijn modulecounters. Daardoor is de SVG niet reproduceerbaar.
- De handleiding leidt stappen af uit de invoegvolgorde, uit de indexbereiken en uit labelregexen.
- `app.js` (418 regels) heeft 13 globale variabelen. Er is geen scheiding tussen toestand, logica en DOM. Een deel
  van de bedrijfslogica zit in de UI (restwaarde van reststukken, CSV-regels, hardgecodeerde teksten over de
  controleregels).

### 2.4 Gereedschap en kwaliteit

- `check.mjs` (sweep met worker threads) is uitstekend en draait in CI.
- **`playwright` staat niet in `package.json`/lockfile**, maar `beeld.cjs`, `galerij.mjs`, `closeup.mjs` en
  `handleidingcheck.mjs` hebben het nodig.
- De statische HTTP-server staat 2× in de code, het ontleden van de URL-parameters 3×.
- Er zijn geen unittests, geen typecontrole (ook geen JSDoc) en geen lint.
- `handleidingcheck.mjs` draait niet in CI.

## 3. Uitgangspunten voor het herontwerp

1. **Geen build-stap, geen framework.** Statische ES-modules op GitHub Pages blijven. Dat is een sterk punt.
2. **Gedragsbehoudend refactoren, met bewijs.** Elke stap levert bit-voor-bit hetzelfde model op (zie fase 0),
   tenzij de stap bewust een fout herstelt. Zo'n herstel krijgt een eigen commit met een uitleg.
3. **Lagen met één richting:**
   `geo` → `catalogus` → `model` (Bouwer + schema) → `bouwstenen` → `ontwerpen` → `analyse` (correcties, controle,
   lijsten) → `uitvoer` (tekening, handleiding, 3D) → `app`/`tools`.
   Een laag importeert alleen naar links.
4. **Betekenis als data, niet als tekst.** Rollen en tags op onderdelen, codes op meldingen, soorten op beslag.
5. **Elke constructie die in twee ontwerpen voorkomt, wordt een bouwsteen** (dit staat al in CLAUDE.md, maar
   wordt nu ook afgedwongen).

## 4. Doelarchitectuur

```
configurator/js/
├── kern/
│   ├── geo.js            vector, binnen, bb, oppervlak, knip, projectie (geen imports)
│   ├── catalogus.js      (ongewijzigd, puur)
│   ├── model.js          Bouwer → geeft een plat Model terug (schema in JSDoc)
│   └── beslagvorm.js     importeert alleen geo
├── bouwstenen/
│   ├── basis.js          assen (nu ook een schuin vlak), paneel, laag, hoekklos, vastzetten, verdeling, knip
│   ├── parameters.js     getal/keuze/afwerking, materiaal- en bevMat-parameter, schroefType
│   ├── schoor.js         schoor + korbeel (één bevestigingsregel)
│   ├── deur.js           Z-deur/kaderdeur, vlakke deur, scharnieren op één as, greep, sluiting
│   ├── raam.js           karm, kilpaar, droppbleck, glazing (uit kozijn.js)
│   ├── dak.js            beschot, dakleer/shingles, druiprand, boeideel, daktrim
│   ├── deksel.js         deksel op klampen + scharnieren (uit kist/hoekbank/zandbak)
│   ├── blad.js · bank.js · kussens.js · verdeel.js   (verhuisd uit ontwerpen/)
│   └── frame.js          poot + regel/zarge, lattenbodem
├── ontwerpen/            alleen ontwerpen; elk bestand exporteert `export const ontwerpen = [...]`
├── analyse/
│   ├── correcties.js     verdubbelSchroeven, verbergSchroeven (muteren, expliciet)
│   ├── controle.js       alleen controleren, geeft meldingen met een code terug
│   ├── stabiliteit.js    kantelen, gewicht, doorbuiging
│   └── lijsten.js        stuklijst, zaagplan, bevestiging, afwerking, kosten
├── uitvoer/
│   ├── svg.js            esc, getallen, tekst, paginanummering, layoutraster
│   ├── tekening2d.js · handleiding.js   (krijgen `opties` mee: valuta, datum, idPrefix)
│   └── viewer3d.js
├── bereken.js            de pijplijn, en niets anders
└── app/                  staat.js (URL + instellingen), formulier.js, tabs/*.js, downloads.js, start.js
```

### Belangrijkste veranderingen in het model

| Nu | Straks |
|---|---|
| Beslag als `delen[]` met `soort:'bekleding'` | `model.beslag[]` met eigen vormen. `delen[]` bevat alleen hout en plaat. Kussens en bekleding komen in `model.overigeVormen[]`. |
| `bouwGroepen` als indexbereik | Elk onderdeel en elke bevestiging krijgt `samenstelling: id` op het moment dat het wordt gemaakt. Verwijderen kan dan veilig via `b.verwijder(deel)`. |
| `b.kantel.push`, `b.afgebroken = true`, `b.lijm += n` | `b.kantel(...)`, `b.afbreken(reden)` en `b.lijm(n, waar)`, gedocumenteerd. |
| Naam-regex `ZICHT`/`RUG` | `zicht: ['boven','voor']` of `rol: 'zitting'` op het onderdeel, met de regex als overgangsvangnet. |
| Meldingen als tekst | `{type, code, tekst}`, bv. `code: 'controle.randafstand'`. De tools filteren op code. |
| `res.model` is de Bouwer | `res.model = b.alsModel()`: platte data, `Object.freeze` in de check-modus. |

## 5. Fasering

Elke fase bestaat uit kleine commits. Na elke commit moeten `node tools/check.mjs` en de snapshotvergelijking
(fase 0) schoon zijn.

### Fase 0: vangnet (± 1 dag)

1. **Snapshot-test** `tools/snapshot.mjs`: maakt per ontwerp × (standaard + 10 vaste seeds) een genormaliseerde
   JSON van model, stuklijst, zaagplan, bevestiging, kosten en meldingen, en slaat de hashes op in
   `tools/snapshot.json`. `--vergelijk` toont per ontwerp wat er verschilt. Dit bewijst dat een refactor niets
   verandert.
2. `playwright` toevoegen als devDependency. `npm run review` en `npm run galerij` gaan via `package.json`.
3. Een `jsconfig.json` met `checkJs` voor `kern/` en `analyse/`, plus JSDoc-typen voor `Deel`, `Bevestiging`,
   `Beslag` en `Model`. Dit zijn alleen controles in de editor/CI (`tsc --noEmit`); er komt geen build bij.
4. CI: snapshot-vergelijking erbij. `handleidingcheck` wordt een nachtelijke of handmatige job.

### Fase 1: lagen rechtzetten (± 1 dag, geen gedragsverandering)

1. `kern/geo.js`: vectorfuncties uit `model.js`, en één `binnen`, `bb`, `oppervlak` en `knip`. Alle kopieën gaan
   hierheen (controle, handleiding, tekening2d, model, `tuin2.js:15`, `bereken.js:42`). Daarmee verdwijnt de cyclus
   `model ↔ beslagvorm`.
2. `blad.js`, `bank.js`, `dak.js`, `verdeel.js` en `kussens.js` verhuizen naar `bouwstenen/`. Bouwstenen
   importeren niet meer uit `controle.js` of `ontwerpen/`.
3. Register: elk ontwerpbestand exporteert `ontwerpen` (een array). `index.js` doet geen namespace-spread meer.
   De categorie staat altijd op het ontwerp. Er komt een schemacontrole bij het laden (`id`, `bouw`, `groepen`).
4. Een `tools/lagen.mjs`-check in CI die importen tegen de laagrichting afkeurt.

### Fase 2: model en pijplijn (± 2–3 dagen)

1. Bouwer-API voor `kantel`, `afbreken` en `lijm`. Ontwerpen gaan mechanisch om (± 50 plekken).
2. `samenstelling`-id per onderdeel en bevestiging; `b.verwijder()`. `bouwGroepen` en `samenstellingen` worden
   daaruit afgeleid. De handleiding en de deeltekeningen gaan op de id's over.
3. Beslag uit `delen` naar `model.beslag[]`. De 24 `bekleding`-filters verdwijnen. Dit is de grootste stap:
   eerst een helper `houtDelen(model)` zodat de consumenten één voor één kunnen overgaan, daarna de opslag
   omzetten.
4. `controle.js` splitsen in `analyse/correcties.js` (muteert, draait eerst) en `analyse/controle.js` (puur).
   Kantelen en gewicht gaan van `bereken.js` naar `analyse/stabiliteit.js`, met één houtdichtheid uit de
   catalogus (nu 480/600 in `bereken.js` en 530 in `kas.js`).
5. Meldingen met `code`. `isControleFout` in `tools/lib.mjs` filtert op code in plaats van op een regex.
6. Zichtvlakken als data (`zicht`/`rol`) in plaats van de `ZICHT`/`RUG`-regex. Eerst beide, en een tool meldt
   waar ze verschillen.

### Fase 3: bouwstenen uitbreiden en monolieten opbreken (± 1–2 weken, per familie)

Volgorde: eerst de bouwsteen, dan de ontwerpen omzetten, en daarna per ontwerp de review uit CLAUDE.md
(`tools/review.mjs`). De snapshot mag hier bewust veranderen: leg het verschil per commit vast.

1. `bouwstenen/parameters.js`: materiaal/bevMat, `getal`, `schroefType`. Dit raakt ± 20 bestanden, mechanisch.
2. `assen` met een schuin vlak (`assen.schuin(origin, u, helling)`). De 7+ kopieën van `Q(s, x, h)` vervallen.
3. `schoor.js`: één schoor/korbeel met `knip` en één bevestigingsregel. De ± 11 kopieën gaan over.
4. `deur.js`: Z-deur/kaderdeur uit `berging.js` als referentie. Daarna gaan `meubels2` (containerberging),
   `kas`, `overkapping` en de deuren in `kozijn.js` over. `raam.js` uit `kozijn.js` (karm, kilpaar, glazing)
   wordt ook gebruikt voor het zijraam van het berghok en de ramen van de kas.
5. `dak.js`: beschot, dakleer en druiprand voor berghok, houtopslag, vogelhuisje, insectenhotel, kerststal en
   overkapping.
6. `deksel.js` en `frame.js` (poot + regel, lattenbodem).
7. **Monolieten splitsen** in deelfuncties per bouwdeel (fundering, frame, wand, dak, deur), eventueel als map
   `ontwerpen/overkapping/`. Doel: geen `bouw` boven ± 150 regels.
8. `hoekbank.js`: de eigen bouwstenen eruit en vervangen door `basis.js`.
9. Een `b.begin`/`b.eind` toevoegen waar dat nu ontbreekt, en `melding('info')` vervangen door `aangepast`
   (inclusief de stille begrenzing in `stelling.js:45`).
10. Bundelbestanden (`klein.js`, `tuin.js`, `tuin2.js`, `meubels2.js`) opsplitsen naar één ontwerp of één familie
    per bestand, met namen die zeggen wat erin staat.

### Fase 4: uitvoer en UI (± 3–4 dagen)

1. `uitvoer/svg.js` met de gedeelde helpers en een layoutraster voor A3 en A4.
2. `tekening2d` en `handleiding` krijgen `opties` mee (valuta, datum, idPrefix): reproduceerbare SVG's, zodat er
   snapshot-tests voor tekeningen mogelijk worden.
3. Ray-marching voor zichtbaarheid en de dieptesortering (`tekenVolgorde`) één keer per view berekenen en delen.
4. `app.js` opsplitsen: `staat.js` (URL, instellingen, één `toestand`-object in plaats van 13 globals),
   `formulier.js`, `tabs/*.js` (zuivere functies `res → html`), `downloads.js`. De bedrijfslogica uit de UI
   (restwaarde, CSV) gaat naar `analyse/`.
5. Tools: een gedeelde `tools/server.mjs` en één functie voor de URL-parameters; `beeld.cjs` wordt `beeld.mjs`.

### Fase 5: borgen

- De regels in CLAUDE.md (paragraaf Techniek en Werkvolgorde) aanpassen aan de nieuwe structuur, en PLAN.md §4/§5
  bijwerken (die beschrijven nog de oude mappenstructuur).
- Waar het kan, de guards als controle met een `code` (bv. een bouwsteen gebruiken in plaats van een schoor met de
  hand: dat is te herkennen aan `rol: 'schoor'` zonder `knip`).

### Stand van uitvoering

| Fase | Status | Branch | Afwijkingen van het plan |
|---|---|---|---|
| 0 | klaar, CI groen | `architectuur-fase0` | De snapshot slaat hashes per groep en per geval op (35 kB), niet per sectie. TypeScript 7 (`tsc`) ondersteunt `/** @type */ this.x;` niet, dus de optionele Bouwer-velden zijn class fields zonder waarde (blijven `undefined`, zoals voorheen). |
| 1 | klaar | `architectuur-fase1` | `model.js`, `catalogus.js` en `beslagvorm.js` staan nog níet in `kern/`: verplaatsen zou botsen met spoor B (die `app.js` opsplitst en dezelfde importpaden raakt). Dat gebeurt na het samenvoegen van spoor B. `bank.js` blijft in `ontwerpen/`: het is een familie zoals `tafel.js`, geen constructie. Bestanden met één ontwerp houden hun default export; alleen bundels exporteren `ontwerpen`. |
| 2 | klaar, op één rest na: `zicht` in de bouwstenen zetten (fase 3) | `architectuur-fase2` (met spoor B en `main` samengevoegd) | De samenstelling op een deel is een **pad** van id's (`samenstelling: number[]`, buiten → binnen), niet één id: dan werken geneste samenstellingen zonder ouderkaart. `bouwGroepen` = `{id, naam, toelichting, diepte}`; `samenstellingen` wordt na de correcties afgeleid (`b.leidSamenstellingenAf()`). De snapshot hasht `samenstelling` niet (boekhouding; wat ervan afhangt wel). Het kantelveld heet `kantelgevallen` (snapshot hasht het onder de oude naam). `controle.js` is een doorverwijzing naar `analyse/controle.js` + `analyse/correcties.js`; `doordringing` staat in `kern/geo.js`. Dichtheid uit de catalogus (`dichtheid_kg_m3`, `Catalogus.dichtheid`). `zicht` op het deel valt zonder expliciete waarde terug op de naam (`zichtUitNaam`); de regex is dus nog niet weg (zie hieronder). Beslag en bekleding staan in `beslagVormen`/`overigeVormen`; de volgorde van maken houdt een privé `_volgorde` bij (`alleVormen`), zonder volgnummer op het deel. |
| 3 | grotendeels: stap 1–4, 6–9 klaar, 5 en 10 half; zie §9 | `architectuur-fase3-dak` | Uitgesteld uit fase 1: `model.js`, `catalogus.js` en `beslagvorm.js` staan nu in `kern/` (eigen laag per bestand in `LAGEN`). `assen.schuin` werd `schuinVlak(o, d, n)` in `basis.js` (alleen dakvlakken met de nok langs x). De korbeel-bevestiging is nog niet geüniformeerd (zie §9). Gevonden en hersteld: kas-dakraam zakte in de dwarsverbinding. |
| 4 | 4.1–4.3 klaar (§9, "Stand fase 4"); 4.4–4.5 eerder via spoor B | `architectuur-fase3-dak` | |
| 5 | open | | |

## 5a. Verdeling over agents (parallel werk)

De fasen 0 → 1 → 2 → 3 vormen één spoor: elke fase raakt `model.js`, `controle.js`, de bouwstenen of de
ontwerpen, en bouwt op de vorige. Twee agents tegelijk op dat spoor geven steeds conflicten. Fase 4.1–4.3
(`svg.js`, `opties`, gedeelde dieptesortering) raakt `tekening2d.js` en `handleiding.js`, die ook in fase 1
(`geo.js`) en fase 2 (beslag uit `delen`) veranderen. Die stappen wachten daarom tot fase 2 klaar is.

**Wat wel los kan: spoor B = fase 4.4 + 4.5 (UI en tools).** Dat raakt alleen bestanden die het hoofdspoor
niet aanraakt:

| | Spoor A (hoofdspoor) | Spoor B (parallel) |
|---|---|---|
| Inhoud | fase 0 → 1 → 2 → 3, daarna 4.1–4.3 en 5 | `app.js` opsplitsen naar `configurator/js/app/` (`staat.js`, `formulier.js`, `tabs/*.js`, `downloads.js`, `start.js`); bedrijfslogica uit de UI naar een pure module; `tools/server.mjs` gedeeld door `beeld` en `galerij`; `beeld.cjs` → `beeld.mjs`; één helper voor URL-parameters in de tools |
| Branch | `architectuur-fase0`, daarna `architectuur-fase1`, … | `architectuur-ui`, afgetakt van `architectuur-fase0` |
| Mag wijzigen | `configurator/js/` behalve `app.js`, `tools/lib.mjs`, `tools/check.mjs`, `tools/snapshot*` | `configurator/js/app.js` → `configurator/js/app/`, `configurator/index.html`, `configurator/css/`, `tools/beeld.cjs`, `tools/galerij.mjs`, `tools/review.mjs`, `tools/closeup.mjs`, `tools/handleiding.mjs`, nieuw `tools/server.mjs` |
| Mag niet wijzigen | `configurator/js/app.js`, de genoemde tools | `model.js`, `bereken.js`, `controle.js`, `lijsten.js`, `tekening2d.js`, `handleiding.js`, `viewer3d.js`, `bouwstenen/`, `ontwerpen/`, `catalogus/` |
| Klaar als | snapshot gelijk (of bewust bijgewerkt), check en typen schoon | UI-test (`beeld`) zonder console-fouten op ± 10 ontwerpen, alle tabs en downloads werken, snapshot gelijk, check schoon |

Spoor B leest uit het resultaat van `bereken` alleen de velden die nu al bestaan. Komt er in fase 2 een
veranderde vorm (beslag uit `delen`, meldingen met `code`), dan past spoor A de tabs aan na het samenvoegen.
Volgorde van samenvoegen: wat het eerst klaar is, eerst naar `main`; de andere branch rebaset.

## 6. Risico's

| Risico | Maatregel |
|---|---|
| Een refactor verandert stilletjes een ontwerp | De snapshot uit fase 0 vóór alles. Een bewuste verandering krijgt een eigen commit met de diff in de beschrijving. |
| Beslag uit `delen` halen raakt alle uitvoer | De helper eerst, de opslag als laatste omzetten. Daarna de visuele review (3D, tekening, handleiding) op ± 10 representatieve ontwerpen. |
| Een bouwsteen past niet op alle varianten | Eerst één referentieontwerp, dan per ontwerp omzetten. De afwijkingen worden opties van de bouwsteen, geen kopie. |
| De omvang van fase 3 | Per familie afronden en committen. De volgorde volgt het nut: deuren en schoren eerst, omdat daar de meeste guards bij horen. |
| Lopend werk in `open_work.md` (afwerkingsreview ronde 2) botst met de refactor | Fase 0–2 eerst afmaken (kort, raakt de ontwerpen nauwelijks). De afwerkingsreview daarna in de nieuwe bouwstenen. |

## 7. Bewust buiten scope

- Geen TypeScript-migratie, bundler of UI-framework (zie uitgangspunt 1). JSDoc + `checkJs` geeft het meeste
  voordeel zonder build.
- Geen andere geometriekern (OpenCascade/STEP). Die staat los van dit herontwerp.
- Geen echte afscherming van de verkoopprijs (dat vraagt een server; staat al in `open_work.md`).

## 8. Besluiten over de open vragen (2 december 2026)

1. **Eerst ombouwen, dan verbeteren, maar wel in dezelfde fase.** Een ombouwcommit laat de snapshot ongewijzigd.
   Een verbetering die een bouwsteen mogelijk maakt (bv. een korbeel die nu overal met `knip` wordt afgezaagd)
   komt in een eigen commit direct erna, met de lijst van veranderde ontwerpen uit `snapshot.mjs` in het
   commitbericht. Zo blijft elke gedragsverandering herleidbaar, zonder dat verbeteringen weken blijven liggen.
2. **Opsplitsen per familie (± 30 bestanden), niet per ontwerp.** Ontwerpen in een familie delen parameters en
   hulpfuncties. Honderd losse bestanden geven vooral importboilerplate. Een ontwerp dat met niets iets deelt,
   gaat naar de familie waar het in de galerij bij hoort (`klein.js` → `wand.js`, `decoratie.js`, …).
3. **`handleidingcheck` gaat in CI, als aparte job naast `check`.** Het is een `[auto]`-guard die nu alleen werkt
   als iemand eraan denkt. De job installeert alleen Chromium (met cache) en draait parallel, dus de controle
   wordt er niet trager van.

## 9. Overdracht: verder met fase 3

Voor een agent die dit werk overneemt. Lees eerst `CLAUDE.md` (werkafspraken, guards), dan §3–§5 hierboven. Fase 2 is
afgerond (stand hieronder bewaard); fase 3 loopt op `architectuur-fase3`.

### Uitgangspunt

- Werk verder op **`architectuur-fase3`** (of tak daarvan af). Merge niet naar `main`; dat doet de gebruiker.
  `architectuur-fase2` en `-fase3` bevatten spoor B en `main` tot en met het tuinhuis; komt er op `main` iets bij,
  voeg het dan eerst samen (conflicten verwacht in `controle.js` → `analyse/`, `ontwerpen/index.js`, en bestanden die
  intussen naar `bouwstenen/` of `kern/` zijn verhuisd).
- Na elke stap moeten deze vier schoon zijn (samen ± 2 min), en ze draaien ook in CI:
  - `npm run check`: alle ontwerpen × 40 instellingen;
  - `npm run snapshot`: het gedrag is ongewijzigd;
  - `npm run typen`;
  - `npm run lagen`.
- Werk in kleine commits:
  - Een ombouwcommit laat de snapshot gelijk.
  - Verandert het gedrag bewust, dan volgt een eigen commit met `npm run snapshot -- --bijwerken`, en het
    commitbericht noemt de veranderde ontwerpen (zie §8.1).
  - Elk commitbericht eindigt met de regel `Co-Authored-By:` van de agent.
- Een verschil onderzoeken: `node tools/snapshot.mjs --toon <id> <geval>` op deze branch en op de vorige, en
  dan de uitvoer vergelijken.
- Groeit een bestand foutloos door `tsc`, voeg het dan toe aan `tsconfig.typen.json`. Alles in `bouwstenen/` wordt al
  gecontroleerd: code die je daarheen verhuist, moet foutloos door `tsc` (tuple-typen met `/** @type */`).
- Let op bij `npm run typen | tail`: het pijpje verbergt de foutcode. Draai de vier controles los of met `&&` zonder pijp.
- In fase 3 mag het gedrag bewust veranderen, maar per ontwerp dat verandert hoort de review uit CLAUDE.md:
  `node tools/review.mjs <id>` (gerichte sweep van 300 instellingen, 3D, tekeningen, UI) en de beelden zelf bekijken.
  De gerichte sweep vindt meer dan `npm run check` (40 instellingen).
- Playwright: de gepinde versie vindt in de cloudomgeving de browser niet zelf; `tools/server.mjs` (`startBrowser`)
  valt terug op `/opt/pw-browsers/chromium`. Tools die nog zelf `chromium.launch()` doen: zet die om naar `startBrowser`.

### Wat er nu is (fase 0 en 1)

- **`tools/snapshot.mjs`**: vangnet met de hele uitvoer van `bereken` per ontwerp (7 gevallen), plus de
  werktekeningen en de handleiding bij de standaardinstelling.
- **`configurator/js/typen.d.ts`**: de vorm van het model (`Deel`, `Bevestiging`, `Beslag`, `Samenstelling`,
  `Kantel`, `Ontwerp`, …). Werk dit bij als het model verandert.
- **`configurator/js/kern/geo.js`**: alle vector- en geometriefuncties (`binnen`, `binnenStrikt`,
  `omhullende`, `grenzen`, `oppervlak`, `volume`, `knip`). Er zijn geen kopieën meer in andere modules.
- **Bouwstenen**: `blad.js`, `dak.js` en `verdeel.js` staan in `bouwstenen/`.
- **`ontwerpen/index.js`**: expliciet register met `controleerRegister`.
- **`tools/lagen.mjs`**: de lagen staan in `LAGEN`. Een nieuwe map, zoals `analyse/`, staat er al in.

### Fase 2, in deze volgorde (elke stap één of enkele commits)

1. **Bouwer-API voor ad-hoc velden** (mechanisch; de snapshot blijft gelijk):
   - `b.kantel.push({...})`/`(b.kantel ??= []).push` (7× in 6 ontwerpen) → `b.kantel({...})`. Let op: het veld
     heet nu ook `kantel`. Geef de opslag een andere naam (`kantelgevallen`) en pas `bereken.js` aan. De naam
     van het veld verandert de snapshot (groep `sterkte`). Kies dus een naam en werk de snapshot in een aparte
     commit bij, of normaliseer de oude naam in `snapshot.mjs`.
   - `b.afgebroken = true` (28× in 20 bestanden) → `b.afbreken()`.
   - `b.lijm += n` (58× in 24 bestanden) → `b.lijmen(n)`. Laat `this.lijm` als teller bestaan.
2. **Samenstelling-id per onderdeel en bevestiging** in plaats van indexbereiken:
   - `begin()` geeft een id. `maakDeel` en `schroef`/`bout` krijgen `samenstelling` (de bovenste id op `_sam`).
   - `bouwGroepen` en `samenstellingen` worden daaruit afgeleid.
   - `b.verwijder(deel)` vervangt de `splice` in `controle.js` (`verbergSchroeven`) en in
     `ontwerpen/tuin2.js:189`.
   - Ontwerpen die in `b.delen` zoeken (`tafel.js:160`, `tuin2.js:201`, `stapelbed.js:138`, `hoekbank.js:96`,
     `klein.js:341`) mogen dat blijven doen, maar muteren niet.
   - Consumenten: `handleiding.js` (`maakStappen` gebruikt `bouwGroepen.start/eind`) en `tekening2d.js`
     (deeltekeningen).
3. **Beslag uit `delen`.** Dit is de grootste stap:
   - Eerst helpers in `model.js`: `houtDelen(model)` (alle delen behalve `soort === 'bekleding'`) en
     `beslagDelen(model)`.
   - Vervang de handmatige filters één module per commit. Waar `'bekleding'` voorkomt:
     - modules: `controle.js` 5×, `handleiding.js` 6×, `model.js` 5×, `lijsten.js` 2×, `viewer3d.js` 2×, en
       `bereken.js`, `verkoop.js`, `tekening2d.js` elk 1×;
     - bouwstenen en ontwerpen: `bouwstenen/basis.js`, `hoekbank.js`, `kas.js` 2×, `overkapping.js`,
       `tafel.js`;
     - tools: `closeup.mjs`, `dbg-los.mjs`.
   - Zet pas daarna de opslag om (`model.beslag[]` en `model.overigeVormen[]` voor kussens en dakleer). Let op:
     bekleding met `kg` telt mee in het gewicht (`bereken.js`).
   - **`viewer3d.js` hoort ook bij spoor A**, maar spoor B kan het aanraken. Vraag de gebruiker of spoor B al
     is samengevoegd voordat je `viewer3d.js` of tabbladcode verandert.
4. **Correcties en controle scheiden**:
   - `verdubbelSchroeven` en `verbergSchroeven` (nu in `controle.js`) gaan naar `analyse/correcties.js`;
     `controleer` en `lijmnaden` gaan naar `analyse/controle.js`.
   - Kantelen en gewicht gaan van `bereken.js` naar `analyse/stabiliteit.js`. Neem één houtdichtheid uit de
     catalogus (480/600 in `bereken.js`, 530 in `kas.js`). Dat is een bewuste gedragsverandering voor kas:
     eigen commit.
   - Houd `controle.js` als doorverwijzing zolang tools ernaar verwijzen.
5. **Meldingen met `code`**:
   - `b.melding(type, tekst, code)`.
   - `isControleFout` in `tools/lib.mjs:58` filtert nu met een regex op de tekst. Laat dat op `code` filteren,
     en houd de regex als terugval tot alle bronnen een code hebben.
6. **Zichtvlakken als data**:
   - `controle.js:322-323` (`ZICHT`/`RUG`-regex op onderdeelnamen) → `zicht`/`rol` op het onderdeel.
   - Eerst beide naast elkaar, met een tool die verschillen meldt; pas daarna de regex weghalen.

### Stand fase 2 (2 december 2026, branch `architectuur-fase2`)

| Stap | Stand | Commits |
|---|---|---|
| 1. Bouwer-API | klaar: `b.kantel()`, `b.afbreken()`, `b.lijmen(n)`; `tools/lagen.mjs` keurt de oude vormen in bouwstenen/ontwerpen af | ombouw, snapshot gelijk |
| 2. Samenstelling-id | klaar: `b.begin()` geeft een id, `samenstelling` (pad) op delen en bevestigingen, `b.verwijder()`, `delenVan(model, id)`; handleiding en controle regel 9 op id's | ombouw + snapshot (`bouwGroepen` zonder indexbereik) |
| 3a. Helpers | klaar: `isHout`, `houtDelen`, `beslagDelen`, `overigeVormen` in `model.js`; alle `'bekleding'`-filters buiten `viewer3d.js` (en `tools/closeup.mjs`, spoor B) gaan erlangs | ombouw, snapshot gelijk |
| 3b. Opslag omzetten | klaar: `delen` = hout en plaat; `beslagVormen`, `overigeVormen`, `alleVormen(model)` (volgorde van maken), `inVolgorde`, `vormenVan`; samenstellingen met `vormen`; `viewer3d.js`, `tekening2d.js`, `handleiding.js` tekenen uit `alleVormen` | ombouw (tekeningen, handleiding, lijsten, gewicht gelijk) + snapshot |
| 4. Correcties ≠ controle | klaar: `analyse/correcties.js`, `analyse/controle.js`, `analyse/stabiliteit.js` (gewicht, kantelen) | ombouw; daarna bewust: douglas 530, trall_gran 480, kas uit de catalogus (25 ontwerpen, alleen gewicht) |
| 5. Meldingen met code | klaar: `b.melding(type, tekst, code = 'ontwerp')`; `isControleFout` op code, regex als terugval (over 1749 meldingen gelijk) | ombouw + snapshot (veld `code`) |
| 6. Zichtvlakken | half: `zicht` op het deel, `verbergSchroeven` leest alleen `d.zicht`; zonder expliciete waarde geldt de naam. `tools/zichtvlakken.mjs` toont afwijkingen | ombouw + snapshot (veld `zicht`) |

**6, de rest**: de bouwstenen (`laag`, `bouwBlad`, `paneel`) en de ontwerpen zetten `zicht` zelf; als
`tools/zichtvlakken.mjs` 0 delen meldt die het zichtvlak nog aan de naam ontlenen, kan `zichtUitNaam` weg. Dat past
bij fase 3 (bouwstenen), en elke afwijking van de naam is een gedragsverandering met een eigen commit.

### Stand fase 3 (2 december 2026, branch `architectuur-fase3-dak`)

Werk verder op **`architectuur-fase3-dak`**: die bevat `architectuur-fase3` (samengevoegd tot en met de
boomrondbank-hoekbalkjes en de korte schroeven van zandbak/bedframe/skistandaard), plus de branches van de agents
hieronder. Komt er op `architectuur-fase3` nog iets bij, voeg het dan samen. Bij een conflict in `tools/snapshot.json`:
neem de eigen versie, controleer met `npm run snapshot` dat alleen de ontwerpen uit de andere branch verschillen, en
werk hem dan bij (`--bijwerken`).

**Eerst doen – hoekbalkje-les als controle.** `analyse/controle.js` regel 11 (`langeSchroeven`, code
`controle.langeSchroef`) meldt een schroef die ≥ 80 mm door een regel gaat en met zijn punt in een plank (≤ 28 mm)
zit. Dat is nu nog `let op`; `node tools/langeschroeven.mjs` geeft per ontwerp de lijst bij de standaardinstelling
(217 schroeven in 10 ontwerpen na de hoekbank-ombouw: werkbank, tuinbank/loungebank/loungestoel (`bouwBank` in `bank.js`), tvmeubel, dressoir,
platenkast, kapstok, tuinhuis, kinderpicknicktafel). Over alle snapshotgevallen: 20 ontwerpen.
Zet ze per ontwerp om naar een doorlopend hoekbalkje 45 × 45 tegen de regel (zie CLAUDE.md, "Geen schroeven dwars door
een hoge regel"), elk als bewuste commit met review. Bij 0 meldingen: het type naar `fout` zodat `npm run check` het
bewaakt.

| Stap | Stand |
|---|---|
| (fase 1-rest) | klaar: `model.js`, `catalogus.js`, `beslagvorm.js` in `kern/`. |
| 1. `parameters.js` | klaar: `getal`, `maatKeuze`, `houtsoortParameter` + `HOUT_BUITEN`, `bevMatParameter`, `afwerkingParameter`, `schroefType`. Stelling, ladder en tuin staan op `HOUT_BUITEN`; picknicktafel (vuren) op `HOUT_BUITEN.gran.groepen` (alleen de groepenlijst veranderde, niet de leverende groep). **Open:** plantenbak, tafel, kist, tuin2, meubels2, hoekbank, kas – controleer per ontwerp met `--toon` of alleen de groepenlijst verandert of ook de leverende groep (prijs, kleur). |
| 2. Schuin vlak | klaar: `schuinVlak(o, d, n)` in `basis.js`, 9 kopieën omgezet (ook het rugkussen in `bank.js`). **Open:** `tuinhuis.js` (± regel 220, vanuit de nok per kant). |
| 3. `schoor.js` | klaar: `schoor` (Z-deur) en `korbeel(b, {hoek, paal, balk, r, n, maat})`, 13 kopieën omgezet. **Open:** (a) één bevestigingsregel voor de korbeel (nu per ontwerp: schroeven door de korbeel, hoekijzer, of schroeven door paal/balk); het voorbeeld met twee schroeven per eind, haaks op de snede, staat in `overkapping.js` bij `korbeel(` – maak er een optie `bevestiging` van en zet de ontwerpen één voor één om, met review. (b) De tafelschoor in `picknicktafel.js` (met `knip`, iteratief bepaalde hoek, twee sneden per eind) komt maar op één plek voor: blijft eigen code. |
| 4. `deur.js`, `raam.js` | klaar: `kaderdeur` (berghok = referentie, containerberging), `raamwerkdeur` (overkapping = referentie, kas); `raam.js` met `karm`, `droppbleck`, `muur`, glas en `bouwRaam`; de kozijndeuren (`deurblad`, `deurVlak`, `deurGeisoleerd`, `bouwDeur`) in `deur.js`. **Open:** het zijraam van het berghok (`berging.js:153`, eigen karm + glas) en de uitzetramen van de kas op `raam.js`/`glazing` zetten; de deur van `kast.js:316` (planken op klampen) is een vierde soort – eventueel `klampdeur`. |
| 5. `dak.js` | half (branch `architectuur-fase3-dak`): `dakbeschot(b, Q, {rijen, x0, x1, n, deel, bevestig})` en `dakbedekking(b, Q, {soort: 'shingles'\|'ytpapp'\|'dakleer', …, kg, m2, artikelen})` naast `druiprand`. Berghok = referentie (met de shingle-artikelen); tuinhuis, houtopslag, vogelhuisje (alleen dakleer) en insectenhotel staan erop, snapshot gelijk. **Open:** (a) tuinhuis en houtopslag geven nog een eigen `kg` en eigen artikelen (tuinhuis 12 kg/m² over een kleiner vlak, eigen teksten; houtopslag zet ytpapp na de druiprand): gelijktrekken is een bewuste commit met review. (b) `Windveer` (berging lessenaarsdak, tuinhuis zadeldak in verstek) en `Boeiboord` per ontwerp. (c) Overkapping (beschot in stukken met naden op de balken, PIR/EPDM over een gebogen afschot) en kerststal in `klein.js` (planken langs de diepte) passen niet op `dakbeschot`: laten bij stap 7. |
| 6. `deksel.js`, `frame.js` | klaar: `deksel(A, {maat, s, planken, vlak, klampen, kv, …})` (planken op dwarse klampen, 2 schroeven per kruising van onderaf), `greepgat(A, {pos, L, dubbel})`, `scharnier(b, {soort, …})` + `SCHARNIEREN`; `frame.js`: `regel(A, {…, eindes, door, …})` (regel tussen poten, schroeven door de poot in de kops) en `lattenbodem(A, {…})`. Hoekbank = referentie; kisten (kussenkist, speelgoedkist, opbergkist, opbergbank) en zandbak (van onderaf geschroefd, `Dekselhelft` als samenstelling, greepgat) bewust erop. **Open:** deksel van de containerberging (`meubels2.js`); `frame.js` alleen in de hoekbank gebruikt (kandidaten: klappicknick, schommelbank, bank); opslagkubus legt 1 schroef per regel in de lattenbodem, de rest 2. |
| 7. Monolieten | klaar voor overkapping (map `ontwerpen/overkapping/`: `maten`, `indeling`, `frame`, `dak`, `wanden`, `afwerking`), kas (map `ontwerpen/kas/`), kast (`bouwMassief` in 10 deelfuncties; `bouwKast` 102 regels bleef), tuinhuis en berghok (deelfuncties in hetzelfde bestand). Gedeelde tussenwaarden via één object `c`; geen functie boven 150 regels; ombouw, ook over 1400 willekeurige instellingen gelijk. **Open (gezien, niet gedaan):** `past`/`MAXL`/`kskr` staan in overkapping, kas en tuinhuis: gedeelde helper; `segmenten` en de stukkenverdeling van het dakbeschot lijken op `splitsLangs`; dode code (`&& false` in `ringbalken`, `.map((q) => q)`, `+ 0`, `eind === 1 ? 1 : 1`, de `profiel`-lus in kas). **Lange schroeven** (CLAUDE.md-regel; deels balk-op-balk, beoordelen): overkapping `dakvlakken` (dakbeschot door de afschotlat, tot ± 190 mm) en `balklaag` (afschotlat, tot ± 190 mm); kas `dakvoetregels` (tot 140 mm) en `spanten` (tot ± 235 mm); kast `massiefTussenwanden` (130–155 mm); tuinhuis `spanten` (spar–gevelregel 210–270 mm, bindbalk–bovenregel 185 mm); berghok `regelwerk` (deurbalk–stijl 225–300 mm, achterregel–stijl 175 mm). |
| 8. `hoekbank.js` | klaar: eigen kopieën vervangen door `vastzetten`, `paneel`, `verdeling`, `onderdeelOp`, `A.omvang`, `assen` per kant, en `regel`/`lattenbodem`/`deksel`. Bewust: kop- en dwarsregels 45 × 70, zitplanken alleen door regels ≤ ± 70 mm (onder deksels hoekbalkje 45 × 45 achter de steunregel), en een bestaande fout hersteld (deksel viel weg bij hoekzitting + kussenopslag). **Open:** frame–frame en frame–stijl nog met constructieschroeven van 120–160 mm (bv. `langsregel–tussenpoot` 160 mm, `zitframe–rugstijl` 140 mm). |
| 9. `begin`/`eind`, `aangepast` | klaar: echte aanpassingen zijn `b.aangepast` (tafel, werkbank, plantenbak, stelling – daar was de begrenzing stil bij ≥ 3 legborden); voorlichtende teksten blijven info. Samenstellingen erbij in kledingrek (zijframes), zaagbok (A-frames), wandplank (consoles), kerstboom (kruisvoet). **Open:** tafel, werkbank, wijnrek, plantenbak, bedframe maken eerst alle poten en dan de regels per kant door elkaar; zijframes daar vragen een andere volgorde van maken (stuklijst verandert): per ontwerp een bewuste commit. |
| 10. Bundels opsplitsen | half: `klein.js` is weg (→ `wand.js`, `decoratie.js`, `keuken.js`, `bedframe.js` = familie bedden); de hulpfuncties gingen naar `gelijkePlanken`/`ripMaat` (`verdeel.js`) en `maatKeuze` (`parameters.js`). **Open:** `tuin.js` + `tuin2.js` samen per familie (voorstel: `pergola.js` = pergola + spaljé, `tuinopslag.js` = houtopslag + fietsenrek + kanorek, `dieren.js` = vogelhuisje + insectenhotel, zandbak los), en `meubels2.js`. Gebruik het script-patroon: blokken tussen de `// =====`-markers verhuizen, imports per gebruikte naam opnieuw opbouwen. |
| (fase 2-rest) | begonnen: `bouwBlad` zet `zicht: 'boven'` zelf (zittingplaten van kruk/stoel/bankjes kregen daardoor een zichtvlak). **Open:** de andere ± 1200 delen (`node tools/zichtvlakken.mjs`). Voorstel: één gescripte ronde die bij `b.blok`/`b.deel`/`A.blok`-aanroepen met een letterlijke naam uit `ZICHT_NAAM` de waarde van `zichtUitNaam` als `zicht` toevoegt (snapshot gelijk), daarna `zichtUitNaam` en de regex weg. |

### Stand fase 4 (2 december 2026)

- **4.1** klaar: `configurator/js/uitvoer/` met `svg.js` (gedeelde helpers `esc`, `f`, `nl`, `rnd`, `tekst`, `lijn`,
  `rechthoek`, `ombreek`, paginanummering `svgBlad`/`alsBladen`, layoutraster `A3`/`A4`, `uitvoerOpties`, `idTeller`),
  `aanzicht.js` (`VIEWS`, `proj`, `tekenVolgorde`, `verborgen`), en `tekening2d.js`, `handleiding.js`, `viewer3d.js`
  verhuisd. `uitvoer/` is laag 7 in `tools/lagen.mjs`.
- **4.2** klaar: `maakTekeningen(res, opties)` en `maakHandleiding(res, opties)` met `{valuta, datum, idPrefix}`; de app
  geeft niets mee (zelfde gedrag). `valuta.js`: `geld(sek, instelling)` met optionele instelling. De snapshot hasht
  tekeningen en handleiding nu met vaste opties zonder regex-normalisatie (alleen bij de standaardinstelling, in SEK).
- **4.3** klaar: projectie, omhulling, diepte en zichtbaarheid één keer per deel en aanzicht (WeakMaps), gedeeld door
  tekening en handleiding. Bit-voor-bit gelijk; tekeningen + handleiding van alle ontwerpen 20,4 s → 4,5 s.
- **Open:** `tekening2d.js` en `handleiding.js` nog niet in `tsconfig.typen.json` (tuple-typen bij `maatlijn`, `kop`
  als string of functie); de kop "SEK" in de kostentabel van het zaagplan blijft "SEK" bij EUR; 4.4/4.5 (spoor B) zijn
  eerder gedaan.

Aanpak die werkte: eerst de bouwsteen zó schrijven dat het referentieontwerp bit-voor-bit gelijk blijft (snapshot
gelijk, ombouwcommit), dan de andere ontwerpen erop zetten als bewuste verandering (eigen commit + snapshotcommit +
review). Gebruik dezelfde rekenvolgorde als het origineel als de snapshot gelijk moet blijven (`a + s·d + h·n`).

### Daarna

- `architectuur-fase2` bevat spoor B (`architectuur-ui`) en `main` tot en met het tuinhuis: samenvoegen naar `main` kan
  in één keer.

- Fase 4.1–4.3 is klaar (zie "Stand fase 4" hieronder).
- Fase 3 afmaken volgens de tabel hierboven; daarna fase 5
  (CLAUDE.md en PLAN.md: o.a. `controle.js` → `analyse/`, `ZICHT`/`RUG` → `zicht`, `b.lijm +=` → `b.lijmen`, de nieuwe
  bouwstenen `parameters`, `schoor`, `deur`, `raam` in de werkvolgorde).
- Werk `open_work.md` (afvinken) en dit document (tabel "Stand van uitvoering") bij aan het eind van elke fase.

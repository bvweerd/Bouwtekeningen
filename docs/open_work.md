# Open werk en ideeën

Levende lijst. Lopend werk staat bovenaan; nieuwe ideeën daaronder. Bij elk item: eerst de
guards (CLAUDE.md), dan opbouwen uit bouwstenen, dan `node tools/review.mjs <id>`.

## Lopend: architectuur en migratie naar bouwstenen

**Herontwerp architectuur (december 2026)**: plan, fasering en verdeling over agents in
[docs/architectuur-herontwerp.md](docs/architectuur-herontwerp.md).
- [x] Fase 0 – vangnet: snapshot-test (`npm run snapshot`), typecontrole (`npm run typen`), playwright gedeclareerd,
      CI uitgebreid (branch `architectuur-fase0`).
- [x] Fase 1 – lagen rechtzetten (`kern/geo.js`, blad/dak/verdeel naar `bouwstenen/`, register, `npm run lagen`)
      (branch `architectuur-fase1`). Verder: overdracht in §9 van het herontwerp.
- [x] Fase 2 – model en pijplijn (branch `architectuur-fase2`, met spoor B en `main` samengevoegd): Bouwer-API,
      samenstelling-id, beslag en bekleding uit `delen`, correcties ≠ controle, stabiliteit, meldingcodes, `zicht` op
      het deel. Rest voor fase 3: `zicht` in de bouwstenen zetten, dan kan de naamregex weg. Zie §9 van het herontwerp.
- [ ] **Geen lange schroeven dwars door een hoge regel** (hoekbalkje-les, CLAUDE.md). Controle 11 in
      `analyse/controle.js` (`controle.langeSchroef`, nu nog `let op`) en de lijst: `node tools/langeschroeven.mjs`.
  - [x] boomrondbank, zandbak, bedframe, skistandaard, hoekloungebank.
  - [ ] Plank op regel (217 schroeven bij de standaardinstelling): werkbank, tuinbank/loungebank/loungestoel
        (`bouwBank` in `bank.js`), tvmeubel, dressoir, platenkast, kapstok, tuinhuis, kinderpicknicktafel; over alle
        snapshotgevallen ook o.a. picknicktafel, bijzettafel, eettafel, schoenenkast, loungetafel, vuurplaatsbank.
  - [ ] Balk op balk (lange constructieschroeven, beoordelen of er een hoekijzer, bout of hoekbalkje hoort):
        overkapping (dakbeschot en afschotlat tot ± 190 mm), kas (spanten tot ± 235 mm, dakvoetregels 140 mm),
        kast massief (tussenwanden 130–155 mm), tuinhuis (spar–gevelregel 210–270 mm, bindbalk–bovenregel 185 mm),
        berghok (deurbalk–stijl 225–300 mm, achterregel–stijl 175 mm), hoekbank (frame–stijl 140–160 mm).
  - [ ] Bij 0 meldingen: controle 11 naar `fout`, zodat `npm run check` het bewaakt.
- [ ] Fase 3 – bouwstenen en monolieten opbreken (branch `architectuur-fase3-dak`). Klaar: kern-verhuizing,
      `parameters.js`, `schuinVlak`, `schoor.js` (schoor + korbeel), `deur.js`, `raam.js`, `deksel.js`, `frame.js`,
      monolieten (overkapping, kas, kast, tuinhuis, berghok), hoekbank op `basis.js`, `aangepast`, `klein.js` opgesplitst,
      `dak.js` half (beschot, bedekking). Open: korbeel-bevestiging, berghok-/kasramen op `raam.js`, windveer/boeiboord,
      `tuin.js` + `tuin2.js` + `meubels2.js` opsplitsen, `zicht` in de overige ontwerpen, houttabellen van de rest.
      Overdracht: §9 "Stand fase 3" van het herontwerp.
- [ ] Fase 4 – uitvoer en UI. 4.1–4.3 klaar (`uitvoer/`, opties, gedeelde dieptesortering); 4.4–4.5 (app.js
      opsplitsen, tools) als parallel spoor B op `architectuur-ui`.
  - [x] Spoor B: `app.js` → `configurator/js/app/` (`start`, `staat`, `formulier`, `downloads`, `params`, `opmaak`,
        `afgeleid` (restwaarde, CSV), `tabs/*.js` als zuivere functies `res → html`); `tools/server.mjs` gedeeld,
        `beeld.cjs` → `beeld.mjs` (test ook alle tabs en downloads), één `leesParams` voor UI en tools.
- [ ] Fase 5 – borgen. Klaar: CLAUDE.md (compact, nieuwe structuur), PLAN.md §4/§5, tools/README. Open: guards als
      controles met een `code` waar het kan; `controle.langeSchroef` naar `fout`.


- [x] Review-gereedschap in de repo (`tools/check.mjs`, `beeld.mjs`, `review.mjs`, `nacorrectie.mjs`).
- [x] Bouwstenen-basis: `assen`, `paneel`, `laag`, `hoekklos`, `vastzetten`; `vanAchter` in de Bouwer.
- [x] Stap 1: kastfamilie (dressoir) en kisten.
- [x] Stap 2: banken (hoekbank, tuinbank, loungebank, schommelbank, palletbank).
- [x] Stap 3: tafels – zarge met hoekklossen + bladklosjes i.p.v. pocket holes (ook kast in plaatmateriaal); geen pocket holes meer.
- [x] Stap 4: overige – nacorrectie 0, alle ontwerpen schoon in de sweep (visuele steekproef).
- [x] Nacorrectie naar 0 (`node tools/nacorrectie.mjs`).
- [x] Stap 5: openstaande ontwerpen: stoel, loungestoel (Adirondack-stijl), ligbed met verstelbare rug,
      stapelbed/hoogslaper, boomrondbank.
- [x] Klap-picknicktafel (`klappicknicktafel`): twee banken, de rug draait 105° om een draaibout in de
      draaipost en wordt de helft van het tafelblad; aanslagklossen voor beide standen. Model: `b.nieuweEenheid()`
      voor losse eenheden (samenhang-controle per bank).
- [x] Bedframe van binnenuit geschroefd; `tools/zicht.mjs` (schroefkoppen op de buitenomtrek) staat op 0, met bewuste uitzonderingen (muurkant, pergola-bovenkant, werkplaats).
- [x] Code-review van de hele codebase (ongebruikte code opgeruimd, sweep + zicht + nacorrectie schoon).

## Nieuwe ideeën

### Wensen (december 2026, deel 2)
- [x] Vlakke stompe binnendeur (40 mm, raamwerk 34 × 70 + hardboard) en geïsoleerde buitendeur (79 mm, PIR).
- [x] Glas enkel / 2-glas / 3-glas (raamdiepte 45 / 56 / 70 mm volgt het glas), ook in de buitendeur.
- [x] Ramen: openslaand, uitzetraam (bovenhangend), stolpraam (zonder middenpost, stolplat + kantschuiven), vast.
- [x] Grepen of handgaten bij alles wat open moet (controle regel 9).
- [x] Realistischer beslag in 3D (`beslagvorm.js`): scharnierpennen, T-blad, beugelgreep, deurkruk + cilinder,
      raamkruk, grendels, oogbout-ring, zwenkwiel, kapstokhaak.
- [x] Fout "Artikel houtdeuvel niet in catalogus" opgelost; check strenger (standaard foutloos, niet-koopbaar
      materiaal telt mee).
- [x] Scharnieren op één draaias (berghokdeur: middelste scharnier op opvulklos) + automatische controle.
- [x] Insteekslot: slotkast (cassette) in de slotkant, voorplaat, sluitplaat in de karm, cilindergat bij de buitendeur.
- [x] Vlakke deur: vulling naar keuze ribben, EPS-cellplast 30 mm of PIR 30 mm (bouwmarkt), PU-lijm.
- [x] Draaggrepen: kisten met keuze geen / handgat in de kopse wand / beugelgreep; krukjes met handgat in de zitting
      (alleen waar eronder ruimte is voor de hand, anders gele melding).
- [x] Fijner beslag: schroefkoppen op hoekijzers, scharnieren, grendels, sloten en grepen.

### Review afwerkingskwaliteit en luxe uitstraling (gepland, december 2026)
Aanleiding: de schoor onder de kraftskiva-tafel sloot niet aan (punt onder de drager) – inmiddels opgelost.
Doel: elk ontwerp ziet eruit als iets dat je zou kopen bij een goede tuinmeubel- of meubelzaak.

Ronde 1 (gedaan): kraftskiva/picknicktafel-schoren, rugstijlen van alle banken en de stoel, spalier (afdeklijst),
klap-picknicktafel (ronde armkoppen), dressoir/kasten (bovenblad vóór de deuren). Bekeken en in orde: tuintafel,
eettafel, kussenkist, pergola, houtopslag, vogelhuisje, bedframe, insectenhotel. Automatisch meten bleek te veel ruis
te geven (een schoor loopt nu eenmaal van de verbinding weg); `tools/closeup.mjs` vervangt het.
Ronde 2 (gedaan): ligbed (ronde koppen aan rugregel en steunarm), kerststal (nok gesloten), wandplank (console-arm
alleen aan de vrije kant afgeschuind), loungetafel (blad werd 150 mm te smal: plankverdeling in blad.js hersteld –
tekort over de spleten verdelen), controle boutafstand langs de vezel gemeten (ronde koppen). Bekeken en in orde:
hoekloungebank (poten = bewuste kier onder de bakken), wijnrek, skistandaard, kledingrek, stapelbed, zaagbok, kanorek,
fietsenrek, droogrek, kerstboom, midzomerstang, adventskandelaar, fotolijst, haardhoutrek/laarzenrek (langsregel
achter), plantentrap, rekken, wand, saunabank, palletbank, c-bijzettafel, wandklaptafel, afkortzaagtafel,
steigerbank, grilltafel, vuurplaatsbank, keukentrolley, zandbak, loungetafel, opbergbank, skiwasbank, salontafel,
tv-meubel, nachtkastje, skirek, dienblad, hoofdeinde, douchemat, vlonder, eetbank, werkbank, saunatafel. De overige
ontwerpen delen hun code met deze families (tafel, kast, kist, bank).
1. [x] ~~Automatisch zoeken~~ → vervangen door close-ups (alles gedaan, zie ronde 1 en 2):
   - [ ] uitstekende punten/stompjes: hoekpunten van schuine delen die > 3 mm voorbij het deel steken waar ze
         tegenaan zitten (schoren, korbelen, regelkoppen);
   - [ ] scherpe kopse kanten in zicht (bovenkant/voorkant) zonder afschuining of afronding;
   - [ ] ongelijke spleten tussen planken in één vlak, ongelijke overstekken rondom;
   - [ ] schroefkoppen in zichtvlakken (bestaande `zicht.mjs`) en beslag buiten het hout (controle regel 10).
2. [ ] **Close-ups** (`tools/closeup.mjs`): per ontwerp automatisch ingezoomd op elke schuine verbinding, elk
       uiteinde en elke hoek, van voor/opzij/onder; per familie doorkijken (tafels/banken → kasten → kisten → tuin/
       buiten → deuren/ramen).
3. [ ] **Checklist luxe details per familie**: randen afgerond of afgeschuind, verstek waar kopse kanten zouden
       zien, verborgen bevestiging, consistente plankbreedtes en spleten, plint/overstek bij kasten, sierdetail
       (afschuining, kraal, schaduwvoeg) waar het past, grepen van hout of zwart beslag in stijl.
4. [x] **Online vergelijken** (gedaan: kussenboxen → dekselhouder/gasveer toegevoegd; plantenbakken zonder zichtbare
       schroeven ✓; bergingen ytterpanel + tochtstrip ✓; Skargaarden-banken: zithoogte 45 / diepte 40 ✓) met hoogwaardige producten per familie (Skargaarden, Byggmax/Bauhaus premium, IKEA
       ÄPPLARÖ/ASKHOLMEN, Pinterest-bouwplannen) en gangbare details overnemen.
5. [ ] **Herstellen per bevinding** met eerst een guard in CLAUDE.md; volgorde: tuinmeubels (meest in zicht) →
       kasten → kisten → overige. Na elke familie: check, review-beelden, commit.

### Wensen (december 2026)
- [x] **Prijzen ook in euro**: keuze kr/€ in de kop van de configurator, instelbare koers (`valuta.js`);
      verkoopinstellingen (uurtarief) blijven in kr.
- [x] **Verkoopprijs alleen voor de beheerder**: verborgen tenzij `?beheer=aan` (onthouden in de browser).
      Let op: de site is statisch, dus dit verbergt alleen. Echte afscherming vraagt een login
      (bv. Cloudflare Access of GitHub Pages achter een proxy) of de verkooplogica uit de publieke code halen.
- [x] **Galerij**: `galerij/index.html` met een 3D-beeld per ontwerp, per categorie, met prijs en gewicht
      (`node tools/galerij.mjs` maakt de beelden opnieuw).
- [x] **Combi's met standaardkussens** (tuinbank, loungebank, loungestoel): optie "Kussens: IKEA
      FRÖSÖN/DUVHOLMEN" (zit 62 × 62, rug 62 × 44 cm) – lengte en zitdiepte worden afgestemd, kussens in 3D
      en in de inkooplijst. Ook op hoek-loungebank, palletbank en schommelbank (bouwsteen `kussens.js`).
      Nog te doen: een tweede merk (bv. Jysk) zodra de maten betrouwbaar online te vinden zijn.
- [x] **Zelfstaand skirek** (`skistandaard`): eindframes met korbelen in beide
      richtingen, ligger met uitsparingen/pennen voor ski's en stokken, optioneel dakje.
- [x] **Geschat totaalgewicht** in de inkooplijst (staat ook in de info en de galerij).
- [x] **Boomrondbank met rugleuning** (optie).
- [x] **Stapelbed/hoogslaper schoren**: korbelen in de lengte; hoogslaper ook in de breedte (kopschotten
      maken het stapelbed in de breedte stijf).

### Kozijnen, deuren en ramen – gebouwd (`kozijn.js`: binnendeur, buitendeur, raam)
1. **Bouwsteen `kozijn`** (`ontwerpen/kozijn.js`): karm van snickerivirke 45 × muurdikte (stijlen,
   bovendorpel, eventueel onderdorpel/tröskel), stoplat/aanslag 15 × 27, foderlijsten 12 × 56 met
   verstek aan beide kanten, stelruimte 5–10 mm met karmskruv; de muur wordt grijs getoond rond de opening.
2. **Maten vanuit de muuropening** (Zweedse modulmaten): deur M7–M10 × 21 (opening = modul, karmyttermått
   = modul − 10), raam M5–M15 × M5–M15. Dagmaat, deurblad en speling volgen daaruit.
3. **Binnendeur**: stijl-en-regeldeur 45 mm (stijlen/regels 45 × 95, onderregel 45 × 145), vullingen van
   verlijmde planken 15 × 95 tussen latten 15 × 27 (of glas in het bovenvak), deuvels + lijm,
   3 scharnieren, slot + kruk op 1000 mm.
4. **Buitendeur**: zelfde deur, dikkere muur, tröskel met afschot (waterhol), tochtstrip, regenlat onderaan
   het blad, buitendeurslot; Zweedse buitendeuren draaien naar buiten.
5. **Raam**: karm met schuine onderdorpel + waterslag (fönsterbleck), draairaam 45 × 70 met 2-glas
   tussen latten, 1 of 2 vakken (middenstijl), scharnieren, raamsluiting, stormhaak.
6. Deeltekeningen: karm, deurblad, raam. Review met tools/review.mjs.
7. [x] Raam als optie in het berghok (vast raam in de zijwand, op de zijregel, met raamregel, karm, glas en waterslag).
8. [x] Tuinhuis (friggebod, `tuinhuis.js`): houtskelet op poeren, zadeldak, buitendeur + ramen uit kozijn.js via
   de bouwsteen `verplaatst` (deur/raam op elke plek en in elke wand).
9. [ ] Later: dubbele deur, bovenlicht, profiel (sponning/kraal) i.p.v. latten zodra de geometrie niet-convexe profielen aankan.

### Binnendeuren met kozijn
- Stompe of opdekdeur, paneeldeur (stijl en regel met vullingen) of geschaafde planken met Z-schoor.
- Kozijn (karm) van geschaafd vuren met aanslag (stoplat), sponning voor de deur, hang- en sluitwerk
  (scharnieren 3 per deur, slotkast, deurkruk) op de juiste hoogtes; maatvoering vanuit de
  muuropening (sparingsmaat) met stelruimte en afwerklijsten (foderlister).
- Zweedse standaardmaten: modulmått 7×21, 8×21, 9×21, 10×21 (dm), dagmaat vs. karmyttermått.

### Buitendeuren
- Zelfde basis als binnendeur, maar dikker (stijlen 45+), regenwerende onderdorpel met waterhol,
  tochtstrip, drie scharnieren of meer, inbraakwerend slot; geïmpregneerd of geverfd hout.
- Varianten: dichte planken-/rabatdeur (schuur, berging), deur met glas (bovenlicht), dubbele deur.

### Ramen en raamkozijnen
- Kozijn met sponning, waterslag/onderdorpel met afschot en druiprand, vast raam en draairaam
  (stijlen/regels met glaslat), glas als bekleding met dikte en gewicht.
- Maatvoering vanuit de muuropening; afdichting (kit, compriband) en aftimmering in de tekening.
- Koppeling met berghok/tuinhuis: raam als optie in een wand.

### Echte montage-instructies (à la IKEA-handleiding) – gebouwd (tab "Handleiding", `handleiding.js`, `node tools/handleiding.mjs <id>`)
1. **Stappen afleiden** uit het model: de volgorde waarin delen worden gemaakt is de bouwvolgorde.
   Elke `b.begin/b.eind`-samenstelling wordt één stap ("maak 2× zijframe"); losse delen daartussen
   worden per soort gegroepeerd. Te veel stappen → aangrenzende kleine stappen samenvoegen (max ± 12).
2. **Bevestiging per stap**: elke schroef/bout/deuvel hoort bij de stap van het laatst geplaatste
   onderdeel waar hij doorheen gaat; per stap geteld per soort en maat (schroef 5 × 70 ×8).
3. **Tekening per stap**: isometrie van alles tot nu toe, eerdere delen lichtgrijs, nieuwe delen in
   houtkleur met positienummer (zelfde nummers als de stuklijst), bevestiging als icoon met aantal.
4. **Bladen (A4 staand)**: voorblad (ontwerp, totaalbeeld, gereedschap-iconen, "2 personen"),
   onderdelenblad (alle posities met een klein beeld, aantal en maat; bevestigingsmiddelen),
   daarna 4 stappen per blad. Geen tekst behalve maten en aantallen.
5. **UI**: tab "Handleiding" in de configurator, afdrukbaar (print → PDF).
6. [x] Stappen bundelen (gelijke samenstellingen n×, herhalende losse delen per soort): dressoir 16 → 13 stappen.
7. [x] Pijlen voor de montagerichting (langs de dikte van het deel), detail-cirkel van een verbinding (uitvergroot,
   schroef in rood), "omdraaien"-icoon bij stappen die van onderaf worden geschroefd.

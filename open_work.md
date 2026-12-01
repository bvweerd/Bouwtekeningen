# Open werk en ideeën

Levende lijst. Lopend werk staat bovenaan; nieuwe ideeën daaronder. Bij elk item: eerst de
guards (CLAUDE.md), dan opbouwen uit bouwstenen, dan `node tools/review.mjs <id>`.

## Lopend: architectuur en migratie naar bouwstenen

- [x] Review-gereedschap in de repo (`tools/check.mjs`, `beeld.cjs`, `review.mjs`, `nacorrectie.mjs`).
- [x] Bouwstenen-basis: `assen`, `paneel`, `laag`, `hoekklos`, `vastzetten`; `vanAchter` in de Bouwer.
- [x] Stap 1: kastfamilie (dressoir) en kisten.
- [x] Stap 2: banken (hoekbank, tuinbank, loungebank, schommelbank, palletbank).
- [x] Stap 3: tafels – zarge met hoekklossen + bladklosjes i.p.v. pocket holes (ook kast in plaatmateriaal); geen pocket holes meer.
- [x] Stap 4: overige – nacorrectie 0, alle ontwerpen schoon in de sweep (visuele steekproef).
- [x] Nacorrectie naar 0 (`node tools/nacorrectie.mjs`).
- [x] Stap 5: openstaande ontwerpen: stoel, loungestoel (Adirondack-stijl), ligbed met verstelbare rug,
      stapelbed/hoogslaper, boomrondbank.
- [ ] Klap-picknicktafel (bank ↔ tafel): vraagt een bouwsteen voor een scharnierend paneel met
      armen (rugleuning die over de zitting naar voren klapt en op de armleuningen van beide banken
      rust). Eerst de bouwsteen `scharnierPaneel(A, {as, hoek, …})` maken (ook bruikbaar voor de
      ligbed-rug en deksels), dan het ontwerp.
- [ ] Bedframe: zijbalk–poot nog met schroeven van buitenaf → hoekklossen zoals bij het stapelbed.
- [ ] Code-review van de hele codebase.

## Nieuwe ideeën

### Wensen (december 2026)
- [ ] **Prijzen ook in euro**: wisselkoers in de catalogus (`valuta: {EUR: …}`), keuze kr/€ in de UI,
      zowel inkoop als verkoop; datum van de koers erbij.
- [x] **Verkoopprijs alleen voor de beheerder**: verborgen tenzij `?beheer=aan` (onthouden in de browser).
      Let op: de site is statisch, dus dit verbergt alleen. Echte afscherming vraagt een login
      (bv. Cloudflare Access of GitHub Pages achter een proxy) of de verkooplogica uit de publieke code halen.
- [x] **Galerij**: `galerij/index.html` met een 3D-beeld per ontwerp, per categorie, met prijs en gewicht
      (`node tools/galerij.mjs` maakt de beelden opnieuw).
- [ ] **Combi's met standaardkussens**: ontwerpen afstemmen op kussenmaten van IKEA (bv. FRÖSÖN/DUVHOLMEN
      buitenkussens: zitkussen 62×62, 116×45, rugkussen 62×44) of een andere stabiele fabrikant
      (Hornbach/Jysk); keuzelijst "kussen" bij banken/loungesets die zitdiepte, zitbreedte per vak en
      rughoogte op het kussen afstemt, en het kussen in de inkooplijst + 3D (als bekleding).
- [ ] **Zelfstaand skirek** (vrijstaand, voor buiten of in de garage): A-frame met korbelen in beide
      richtingen, ligger met uitsparingen/pennen voor ski's en stokken, optioneel dakje.
- [x] **Geschat totaalgewicht** in de inkooplijst (staat ook in de info en de galerij).
- [x] **Boomrondbank met rugleuning** (optie).
- [x] **Stapelbed/hoogslaper schoren**: korbelen in de lengte; hoogslaper ook in de breedte (kopschotten
      maken het stapelbed in de breedte stijf).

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

### Echte montage-instructies (à la IKEA-handleiding)
- Per samenstelling (`b.begin`/`b.eind`) een genummerde stap met een isometrische tekening van
  alleen de delen die erbij komen, de vorige stap lichtgrijs, en pijlen voor de montagerichting.
- Onderdelenoverzicht per stap: plaatjes van de onderdelen met letter + aantal, bevestigingsmiddelen
  op ware grootte (schroef 4×40 ×8), benodigd gereedschap als icoontjes.
- Volgorde uit de bouwstenen afleiden (romp → panelen → deuren → afwerking); geen tekst nodig
  behalve maten en aantallen. Als extra blad(en) in de werktekening en als printbare PDF.

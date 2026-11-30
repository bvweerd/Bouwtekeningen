# Plan: bouwtekeningen voor eenvoudige houten meubels (Zweden)

## 1. Doel

Een eigen, groeiende bibliotheek van bouwtekeningen voor eenvoudige meubels van
vurenhout (Zweeds: *gran*) en grenen (*furu*), voor binnen en buiten. Elk ontwerp
levert:

| Uitvoer | Formaat | Waarvoor |
|---|---|---|
| **3D-model** | STEP + GLB, en een HTML-viewer | Ronddraaien, controleren, laten zien |
| **2D-werktekening** | PDF (A3/A4) + SVG | Aanzichten met maten, op papier mee de werkplaats in |
| **Onderdelentekeningen** | PDF | Per onderdeel: lengte, verstekhoeken, boorgaten |
| **Explosietekening** | PDF/PNG | Hoe alles in elkaar past |
| **Zaaglijst** | CSV + tabel op de tekening | Wat er uit welke plank komt |
| **Inkooplijst** | CSV/Markdown | Wat je bij Byggmax, Bauhaus of Beijer koopt, plus de prijsindicatie |
| **Montagestappen** | Markdown met afbeeldingen | Bouwvolgorde |

Alles komt uit **één parametrisch bronbestand per meubel**. Verander je de lengte
van de picknicktafel van 1800 naar 2100 mm, dan worden het 3D-model, de
tekeningen, de zaaglijst en de inkooplijst automatisch opnieuw gemaakt.

## 2. Uitgangspunten en ontwerpregels

1. **Alleen standaardmaten uit Zweedse bouwmarkten.** De maten staan in
   `catalogus/virke_se.yaml`. Een ontwerp mag alleen doorsneden uit die
   catalogus gebruiken. Het script geeft een fout als dat niet zo is.
2. **Bij voorkeur alleen afkorten, niet in de lengte zagen.** Dan heb je alleen
   een afkortzaag of cirkelzaag nodig, geen tafelzaag. Zagen in de lengte mag
   alleen als het expliciet op de tekening staat (bijv. "rippen").
3. **Maten in millimeters.** Op de tekeningen staan alleen echte (gehyvelde)
   maten, dus 45×95 en niet "2×4". Teken volgens de Europese projectiemethode
   (*first angle*, ISO 128 / SS-ISO).
4. **Buiten:**
   - óf **tryckimpregnerat** hout (klasse NTR/AB voor boven de grond, NTR/A voor
     contact met de grond),
   - óf onbehandeld gran met lijnolie of **Falu Rödfärg**/lijnoliefverf, en
     hout dat niet direct op de grond staat (voetjes, *plintar*).
   - Schroeven en bouten van RVS (A2/A4) of thermisch verzinkt.
5. **Binnen:** hyvlat furu/gran, limfogskiva (verlijmd paneel) of plywood.
6. **Eenvoudige verbindingen.** Kies in deze volgorde: schroeven, slotbouten
   (*slottbult* M8/M10), houten deuvels, pocket holes (*snedskruv*), halfhouts
   verbinding en pen-gat (alleen bij gevorderde ontwerpen).
7. **Ergonomische standaardmaten** staan in `docs/ergonomie.md`: zithoogte
   430–450 mm, tafelhoogte 720–750 mm, loungezit 350–400 mm, enzovoort.

## 3. Gereedschap (software)

**Keuze: Python + [build123d](https://github.com/gumyr/build123d)** (open source
CAD-bibliotheek, gebaseerd op OpenCascade, dezelfde kern als FreeCAD).

Waarom deze keuze:
- **Parametrisch en als tekst.** Ontwerpen zijn code. Daardoor werkt git als
  versiebeheer en kun je varianten maken (lang/kort, 2/4 zitplaatsen).
- **Echte volumemodellen.** Verstekzagen, schuine poten (picknicktafel), gaten
  en uitsparingen werken goed, en de export naar STEP werkt in elk CAD-programma.
- **2D-projecties.** build123d kan aanzichten met verborgen lijnen naar SVG
  projecteren. Daaroverheen tekenen we een eigen laag met maatlijnen, een
  titelblok en een stuklijst.
- **Gratis.** Het draait op Linux, Windows en Mac en heeft geen licentie nodig.

Aanvullende hulpmiddelen:

| Taak | Tool |
|---|---|
| Vlotte voorvertoning tijdens het ontwerpen | `ocp_vscode` (3D-viewer in VS Code) |
| 3D-viewer in de browser | `<model-viewer>`/three.js met GLB-export |
| PDF van SVG | `cairosvg` of Inkscape CLI |
| Zaagoptimalisatie | eigen 1D-*bin-packing* (first-fit decreasing, zaagsnede 3 mm) |
| Handmatig bijwerken of controleren | FreeCAD (opent STEP) |
| Publiceren | GitHub Pages: per ontwerp een pagina met 3D-viewer en PDF |

*Alternatieven die zijn overwogen:* SketchUp Free werkt prettig, maar is niet
parametrisch en de export is beperkt. Met Fusion 360 zit je vast aan een
licentie of cloud. FreeCAD + TechDraw is sterk, maar je moet veel klikken. Het
blijft beschikbaar als nabewerker.

## 4. Mappenstructuur

```
Bouwtekeningen/
├── PLAN.md                  ← dit document
├── IDEEEN.md                ← ideeënlijst (backlog)
├── catalogus/
│   └── virke_se.yaml        ← Zweedse standaardmaten + prijzen
├── docs/
│   ├── ergonomie.md         ← standaard zit-/tafel-/werkhoogtes
│   ├── verbindingen.md      ← schroefafstanden, bouttypes, voorboren
│   └── woordenlijst.md      ← NL ↔ SV (bouwmarkttermen)
├── bouwtekening/            ← de gedeelde Python-bibliotheek
│   ├── catalogus.py         ← laadt YAML, controleert doorsneden
│   ├── onderdelen.py        ← Plank, Balk, Paneel (+ afkorten, verstek, gaten)
│   ├── verbindingen.py      ← schroef, slotbout, deuvel (alleen tekenen + tellen)
│   ├── meubel.py            ← Meubel = verzameling onderdelen + metadata
│   ├── tekening2d.py        ← aanzichten, maatlijnen, titelblok, stuklijst
│   ├── export3d.py          ← STEP, GLB, HTML-viewer
│   ├── zaaglijst.py         ← zaaglijst + optimalisatie op standaardlengtes
│   └── cli.py               ← `bouw picknicktafel --lengte 2100`
├── ontwerpen/
│   ├── picknicktafel/
│   │   ├── ontwerp.py       ← parameters + opbouw
│   │   └── README.md        ← beschrijving, foto's van het resultaat
│   └── ...
└── uitvoer/                 ← gegenereerd (niet in git, wel via CI/Pages)
    └── picknicktafel/
        ├── picknicktafel.pdf
        ├── picknicktafel.step
        ├── picknicktafel.glb
        ├── viewer.html
        ├── zaaglijst.csv
        └── inkooplijst.md
```

## 5. Hoe een ontwerp eruitziet (concept)

```python
from bouwtekening import Meubel, Plank, Balk, param

class Bijzettafel(Meubel):
    naam = "Bijzettafel Enkel"
    lengte  = param(500, min=350, max=800)
    breedte = param(500)
    hoogte  = param(450)

    def bouw(self):
        poot = Balk("45x45", lengte=self.hoogte - 22)        # moet in catalogus staan
        for x, y in self.hoeken(inset=20):
            self.voeg_toe(poot, op=(x, y, 0), label="Poot")
        aantal = self.passend_aantal("22x95", self.breedte, spleet=5)
        for i in range(aantal):
            self.voeg_toe(Plank("22x95", lengte=self.lengte),
                          op=(0, i * 100, self.hoogte - 22), label="Blad")
        self.schroef("Blad", "Regel", type="4x40", per_kruising=2)
```

`bouw bijzettafel` maakt dan alle uitvoer uit §1.

## 6. Normen voor de tekeningen

- **Blad:** A3 liggend voor het geheel, A4 voor onderdeeldetails.
- **Aanzichten:** vooraanzicht, zijaanzicht en bovenaanzicht (first angle) plus
  een isometrie. Schaal 1:10 of 1:5, kleine onderdelen 1:2.
- **Maatvoering:** de totaalmaten, de positie van elk onderdeel vanaf één
  referentiehoek (*ketting- of basismaatvoering*), en de hoeken in graden.
- **Onderdelen:** een positienummer in een cirkel, dat terugkomt in de
  stuklijst (pos., aantal, doorsnede, lengte, hoek A/B, opmerking).
- **Titelblok:** naam, versie (git-hash), datum, schaal, houtsoort/klasse,
  ontwerper.
- **Nerfrichting** van panelen aangeven met een pijl.
- **Lijntypen:** zichtbaar = doorgetrokken, verborgen = gestreept,
  hartlijnen = streep-punt.

## 7. Fasering

### Fase 0: Catalogus en kennis (nu, vanuit Nederland)
- [x] Eerste versie `catalogus/virke_se.yaml` met gangbare Zweedse maten.
- [ ] Bij verhuizing: de catalogus checken in de eigen lokale winkels (Byggmax,
      Bauhaus, Beijer, XL-Bygg, Hornbach, de lokale *brädgård*) en de prijzen
      per *löpmeter* invullen.
- [ ] Woordenlijst NL↔SV (`docs/woordenlijst.md`).
- [ ] `docs/ergonomie.md` en `docs/verbindingen.md` schrijven.

### Fase 1: Toolchain (proof of concept)
- [ ] Python-project opzetten (`pyproject.toml`, build123d, ocp_vscode, pyyaml).
- [ ] `Plank`/`Balk`/`Paneel` met afkorten en verstek, en controle tegen de
      catalogus.
- [ ] 3D-export (STEP/GLB) en een HTML-viewer.
- [ ] 2D: drie aanzichten + isometrie naar SVG, maatlijnen, titelblok en
      stuklijst, samengevoegd tot één PDF.
- [ ] Zaaglijst en inkooplijst met optimalisatie op standaardlengtes.
- [ ] **Testontwerp:** krukje of bijzettafeltje (alleen rechte delen).

### Fase 2: Eerste echte ontwerpen
Volgorde van makkelijk naar moeilijk, elk nieuw ontwerp voegt één nieuwe
techniek toe:
1. Plantenbak (*odlingslåda*): eenvoudig, rechte delen.
2. Bijzettafel: pootjes + blad.
3. Wijnrek: herhaalpatroon en uitsparingen.
4. **Picknicktafel**: schuine poten, verstek, slotbouten.
5. **Loungebank buiten**: zithoek en rugleuning onder een hoek.
6. TV-meubel: paneelmateriaal, laden/kleppen.
7. **Schommelbank**: belastingsberekening, ophangpunten, frame.

### Fase 3: Uitbreiden en publiceren
- [ ] GitHub Actions: bij elke push alle ontwerpen bouwen.
- [ ] GitHub Pages: catalogussite met een kaart per meubel, 3D-viewer en
      downloadbare PDF.
- [ ] Varianten (bijv. "picknicktafel kind", "picknicktafel 8 personen").
- [ ] Na het bouwen: foto's en lessen terugschrijven naar de README van het
      ontwerp.

### Fase 4: Extra's (optioneel)
- Kostenraming per ontwerp uit de catalogusprijzen.
- Sterkteberekening voor dragende delen (schommelbank, hangbed, bank) volgens
  Eurocode 5 / C24-waarden.
- Kniplijst voor plaatmateriaal (2D-nesting voor plywood/limfog).
- Mallen (*jigs*) als eigen ontwerpen, bijv. een mal voor de schuine poten van
  de picknicktafel.

## 8. Checklist per ontwerp (Definition of Done)

- [ ] Alle doorsneden en plaatmaten komen uit de catalogus.
- [ ] Elk onderdeel past in een verkrijgbare standaardlengte (inclusief
      zaagverlies).
- [ ] 3D-model en viewer gecontroleerd: geen botsingen, alles is verbonden.
- [ ] Werktekening met alle maten die nodig zijn om te bouwen.
- [ ] Zaaglijst, inkooplijst en lijst met bevestigingsmiddelen.
- [ ] Montagevolgorde in maximaal ~10 stappen.
- [ ] Buiten: houtklasse, afwerking en roestvrije bevestiging gespecificeerd.
- [ ] Dragend/zittend: stabiliteit gecontroleerd (niet kiepen, schoren
      aanwezig).

## 9. Risico's en open punten

| Punt | Aanpak |
|---|---|
| Het assortiment verschilt per winkel en regio | Catalogus heeft per maat een `beschikbaarheid`-veld, controleren bij verhuizing |
| Gehyvelde maten wijken soms 1–2 mm af (21 vs 22 mm) | Doorsnede is een parameter. Ontwerpen niet afhankelijk maken van exacte dikte waar het niet nodig is |
| Tryckimpregnerat hout krimpt en trekt krom | Spleet tussen planken (5–8 mm), hout laten drogen voor afwerking |
| Schommelbank/hangende meubels: veiligheid | Ophangpunten en kettingen met een veilige werklast, berekening op de tekening |
| Leercurve build123d | Klein beginnen (fase 1), herbruikbare bibliotheek |

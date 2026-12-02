# Open werk

Levende lijst: alleen wat loopt of nog open staat. Bij elk item: eerst de guards (CLAUDE.md), dan opbouwen uit
bouwstenen, dan `node tools/review.mjs <id>`. Afgerond werk staat in de git-geschiedenis; ideeën voor nieuwe
ontwerpen staan onder "Nieuwe ontwerpen".

## Lopend

- [ ] **Geen lange schroeven dwars door een hoge regel** (hoekbalkje-les, CLAUDE.md). Controle 11 in
      `analyse/controle.js` (`controle.langeSchroef`, nu `fout`); lijst: `node tools/langeschroeven.mjs` (leeg).
  - [x] boomrondbank (zitting op hoekbalkjes; rugleuning: planken vóór de stijlen, van achteren door een rugklamp),
        zandbak, bedframe, skistandaard, hoekloungebank (ook de tussenpoot naast de regel), fietsenrek (paal naast de
        eindregel met slotbouten), containerberging (wanden dicht tot onder het deksel).
  - [x] Plank op regel: werkbank (ook dun blad op de bovenregels), tafelfamilie (balkjes van poot tot poot over
        de hoekklossen, buitenste plank op het balkje), tuinbank/loungebank/loungestoel, kasten (achterwand van achteren
        op de romp), kapstok (hoekbalkje onder de hoedenplank), tuinhuis (hoekschroeven vanuit de zijwandstijl),
        picknicktafels.
  - [x] Balk op balk beoordeeld (`langeSchroeven(model, { maxPlank: 1000 })`): bovenregel/balk van bovenaf met een
        konstruktionsskruv in de stijl of paal is gangbare houtskeletbouw en staat er overal samen met een hoekijzer,
        stormanker, slotbout of schuine schroeven door de vogelbek (pergola, houtopslag, kanorek, overkapping, kas,
        tuinhuis); berghok: deurbalk en achterregel zijn de bovenregel van het regelwerk, de spanten erop met
        hoekijzers. Geen wijziging nodig.
  - [x] Controle 11 staat op `fout`, zodat `npm run check` het bewaakt.
- [x] **Architectuur** ([architectuur-herontwerp.md](architectuur-herontwerp.md), §9): fase 0–5 klaar en in `main`.
- [x] **Zijframes als samenstelling**: tafelfamilie (2 poten + korte zarge [+ onderregel] met hoekklossen), werkbank,
      wijnrek (voor- en achterframe), plantenbak (korte zijden), bedframe (kopframes). Onderdelen gelijk, alleen
      volgorde en deeltekeningen.
- [x] **Dakbedekking gelijktrekken**: `dakArtikelen` in `bouwstenen/dak.js` (shingles, ytpapp); tuinhuis en houtopslag
      zonder eigen `kg` en artikelteksten.

## Afwerkingskwaliteit en luxe uitstraling

Doel: elk ontwerp ziet eruit als iets dat je bij een goede tuinmeubel- of meubelzaak zou kopen. Ronde 1 en 2 zijn
gedaan (alle families bekeken met `tools/closeup.mjs`, bevindingen hersteld en als guard vastgelegd).
- [ ] **Close-ups per familie** (`node tools/closeup.mjs <id …>`): elke schuine verbinding, elk uiteinde en elke hoek
      van voor/opzij/onder; volgorde tafels/banken → kasten → kisten → tuin/buiten → deuren/ramen.
- [ ] **Checklist luxe details per familie**: randen afgerond of afgeschuind, verstek waar kopse kanten zouden zien,
      verborgen bevestiging, consistente plankbreedtes en spleten, plint/overstek bij kasten, sierdetail (afschuining,
      kraal, schaduwvoeg) waar het past, grepen van hout of zwart beslag in stijl.
- [ ] **Herstellen per bevinding**, eerst een guard in CLAUDE.md; tuinmeubels → kasten → kisten → overige. Na elke
      familie: check, review-beelden, commit.

## Nieuwe ontwerpen (ideeën)

- [x] Wijnrek wandmodel, flessen schuin: `wandwijnrek` (balken 45 × 95 met halsgaten Ø32 onder 10–30°, flessen in
      3D als illustratie, elke staander met 2 verzonken muurschroeven).
- [x] Mobiele zaagbok-set, inklapbaar: `klapzaagbok` (helften met 2 scharnieren op de nok, poten buiten, spreidlijn).
- [ ] Salontafel met opbergvak/klep (★★, binnen; limfog 18/28 mm): vraagt een klep-bouwsteen (deel van het blad als
      deksel op een romp onder het blad, of een valklep voor in het vak) – nog niet begonnen.
- [ ] Poppenhuis / speelkeuken (★★★, binnen; 12 mm plywood): plaatontwerp met veel kleine delen – nog niet begonnen.

## Wensen

- [ ] Kussens: een tweede merk naast IKEA FRÖSÖN/DUVHOLMEN (bv. Jysk) zodra de maten betrouwbaar online staan.
- [ ] Kozijnen: dubbele deur, bovenlicht, dichte planken-/rabatdeur als variant; profiel (sponning/kraal) in plaats
      van latten zodra de geometrie niet-convexe profielen aankan.
- [ ] Verkoopprijs echt afschermen (nu alleen verborgen met `?beheer=aan`): vraagt een login, bv. Cloudflare Access,
      of de verkooplogica uit de publieke code halen.

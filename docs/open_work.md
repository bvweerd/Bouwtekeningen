# Open werk

Levende lijst: alleen wat loopt of nog open staat. Bij elk item: eerst de guards (CLAUDE.md), dan opbouwen uit
bouwstenen, dan `node tools/review.mjs <id>`. Afgerond werk staat in de git-geschiedenis; ideeën voor nieuwe
ontwerpen staan onder "Nieuwe ontwerpen".

## Lopend

- [x] **Geen lange schroeven dwars door een hoge regel** (hoekbalkje-les, CLAUDE.md). Controle 11 in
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
- [x] **Ronde 3** (close-ups alle families): kisten kregen een plint rondom in verstek en hoeklatten over de kopse
      kanten (guard kist-les, bouwsteen `hoeklatten`); plantenbak en zandbak ook hoeklatten (zandbak: wanden van
      binnenuit door de hoekpalen); muurankers onzichtbaar onder het bovenste deel; droogrek met draagregels achter de
      planken; rondhout als cilinder. Tafels/banken, kasten, buiten (pergola, houtopslag, fietsenrek, spalje,
      vogelhuisje, insectenhotel) en deuren/ramen zonder bevindingen.
- [ ] Volgende ronde: sierdetails waar het past (kraal, schaduwvoeg) en houten grepen als keuze naast zwart beslag.

## Nieuwe ontwerpen (ideeën)

- [x] Wijnrek wandmodel, flessen schuin: `wandwijnrek` (balken 45 × 95 met halsgaten Ø32 onder 10–30°, flessen in
      3D als illustratie, elke staander met 2 verzonken muurschroeven).
- [x] Mobiele zaagbok-set, inklapbaar: `klapzaagbok` (helften met 2 scharnieren op de nok, poten buiten, spreidlijn).
- [x] Salontafel met opbergvak: `salontafelklep` (massief: zarge van 2 verlijmde planken, bodem van planken met
      gerepte stroken tussen de poten, het blad als klep op klampen met scharnieren, gasveren en greepgat; bouwstenen
      `hoekklos`, `deksel`, `greepgat`, `scharnier`).

## Wensen

- [ ] Kussens: een tweede merk naast IKEA FRÖSÖN/DUVHOLMEN (bv. Jysk) zodra de maten betrouwbaar online staan.
- [ ] Kozijnen: dubbele deur, bovenlicht, dichte planken-/rabatdeur als variant; profiel (sponning/kraal) in plaats
      van latten zodra de geometrie niet-convexe profielen aankan.
- [ ] Verkoopprijs echt afschermen (nu alleen verborgen met `?beheer=aan`): vraagt een login, bv. Cloudflare Access,
      of de verkooplogica uit de publieke code halen.

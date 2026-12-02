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
  - [ ] Balk op balk (lange constructieschroeven; beoordelen of er een hoekijzer, bout of hoekbalkje hoort):
        overkapping (dakbeschot en afschotlat tot ± 190 mm), kas (spanten tot ± 235 mm, dakvoetregels 140 mm),
        kast massief (tussenwanden 130–155 mm), tuinhuis (spar–gevelregel 210–270 mm, bindbalk–bovenregel 185 mm),
        berghok (deurbalk–stijl 225–300 mm, achterregel–stijl 175 mm), hoekbank (frame–stijl 140–160 mm).
  - [x] Controle 11 staat op `fout`, zodat `npm run check` het bewaakt.
- [x] **Architectuur** ([architectuur-herontwerp.md](architectuur-herontwerp.md), §9): fase 0–5 klaar en in `main`.
- [ ] **Zijframes als samenstelling** in tafel, werkbank, wijnrek, plantenbak, bedframe: eerst de twee zijframes (poten +
      korte regel) in elkaar zetten, dan de lange regels (verandert de volgorde van maken en de stuklijst; per ontwerp
      een bewuste commit met review).
- [ ] **Dakbedekking gelijktrekken**: tuinhuis en houtopslag geven `dakbedekking` nog een eigen `kg` en eigen
      artikelteksten.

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

- [ ] Salontafel met opbergvak/klep (★★, binnen; limfog 18/28 mm).
- [ ] Wijnrek wandmodel, flessen schuin (★★, binnen; 22×145).
- [ ] Poppenhuis / speelkeuken (★★★, binnen; 12 mm plywood).
- [ ] Mobiele zaagbok-set, inklapbaar (★★, werkplaats; 45×95).

## Wensen

- [ ] Kussens: een tweede merk naast IKEA FRÖSÖN/DUVHOLMEN (bv. Jysk) zodra de maten betrouwbaar online staan.
- [ ] Kozijnen: dubbele deur, bovenlicht, dichte planken-/rabatdeur als variant; profiel (sponning/kraal) in plaats
      van latten zodra de geometrie niet-convexe profielen aankan.
- [ ] Verkoopprijs echt afschermen (nu alleen verborgen met `?beheer=aan`): vraagt een login, bv. Cloudflare Access,
      of de verkooplogica uit de publieke code halen.

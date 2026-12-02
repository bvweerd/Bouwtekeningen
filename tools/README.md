# Review-gereedschap

Eenmalig: `npm install` (js-yaml). Playwright/Chromium moeten beschikbaar zijn.

| Commando | Wat |
|---|---|
| `node tools/check.mjs` | alle ontwerpen: standaard + 40 willekeurige instellingen, parallel (± 45 s) |
| `node tools/check.mjs kast dressoir -n 300` | gerichte sweep van enkele ontwerpen |
| `node tools/beeld.cjs dressoir ["kolommen=4"]` | 3D vanuit 4 hoeken, werktekeningen, UI-test → `tools/out/` |
| `node tools/review.mjs dressoir --variant "kolommen=4"` | alles achter elkaar, in de vaste volgorde |
| `node tools/nacorrectie.mjs` | welke ontwerpen nog op verbergSchroeven/verdubbelSchroeven leunen (doel: 0) |

Vaste volgorde bij elk nieuw of gewijzigd ontwerp: feedback eerst als guard in CLAUDE.md →
ontwerp opbouwen uit bouwstenen (`configurator/js/bouwstenen/`) → `review.mjs` → beelden bekijken
→ volledige `check.mjs` → commit.

## Overige rapporten

- `node tools/zicht.mjs [id …]` – schroefkoppen op de buitenomtrek (moet 0 zijn; bewuste uitzonderingen
  staan met reden in `TOEGESTAAN`).
- `node tools/handleiding.mjs <id> ["a=1&b=2"]` – montagehandleiding als PNG's + stappenlijst.
- `node tools/galerij.mjs [id …]` – galerijbeelden en `galerij/index.html` opnieuw maken.
- `node tools/handleidingcheck.mjs [id …]` – rendert alle montagehandleidingen en meldt elementen buiten de pagina of buiten het kader van een stap.

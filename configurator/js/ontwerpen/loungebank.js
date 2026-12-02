// Loungebank buiten: laag, diep, schuine rug, brede armleuningen voor een glas.
import { bankParameters, bankGroepen, bouwBank } from './bank.js';

export default {
  id: 'loungebank',
  categorie: 'Tuin & terras',
  naam: 'Loungebank buiten',
  sv: 'Loungesoffa utomhus',
  buiten: true,
  marktprijs: { omschrijving: 'Utomhussoffa Brooklyn (Baltic Garden)', prijs: 3055, bron: 'Byggmax 2026-11-30' },
  beschrijving: 'Lage, diepe loungebank voor kussens (± 10 cm dik), schuine rug en brede armleuningen. Zelfde constructie als de tuinbank.',
  parameters: bankParameters({ lengte: 1800, zithoogte: 360, zitdiepte: 620, rughoek: 110, rughoogte: 480, armleuning: true, zitplank: '28x145', armplank: '45x145' }),
  groepen: bankGroepen,
  bouw(p, b) {
    bouwBank(b, p);
    b.infoRegel('Kussens', `zitkussen ± ${Math.round(p.lengte - 60)} × ${p.zitdiepte} × 100 mm`);
  },
};

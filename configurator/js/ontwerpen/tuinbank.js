// Tuinbank met rugleuning (zie bank.js voor de constructie).
import { bankParameters, bankGroepen, bouwBank } from './bank.js';

export default {
  id: 'tuinbank',
  categorie: 'Tuin & terras',
  naam: 'Tuinbank met rugleuning',
  sv: 'Trädgårdsbänk med ryggstöd',
  buiten: true,
  beschrijving: 'Klassieke tuinbank: verticale poten, schuine rugstijlen binnen de zitregels (slotbouten door poot, regel en rugstijl), optioneel armleuningen.',
  parameters: bankParameters({ lengte: 1500, zithoogte: 440, zitdiepte: 450, rughoek: 104, rughoogte: 420, armleuning: true, zitplank: '28x120', armplank: '45x95' }),
  groepen: bankGroepen,
  bouw(p, b) { bouwBank(b, p); },
};

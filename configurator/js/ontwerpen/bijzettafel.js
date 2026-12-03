// Bijzettafel: preset van de tafelfamilie (tafel.js).
import { maakTafel } from './tafel.js';

export default maakTafel({ // #41
  id: 'bijzettafel', naam: 'Bijzettafel', sv: 'Sidobord', categorie: 'Woonkamer',
  beschrijving: 'Eenvoudige bijzettafel met vier poten en een zarge, verbonden met hoekklossen aan de binnenkant (lijm en schroeven, niets zichtbaar) of, als optie, met deuvels en lijm.',
  std: { lengte: 500, breedte: 500, hoogte: 500, overstek: 20, poot: '45x45', zarge: '21x69', onderplank: true, bladDoorsnede: '21x118' },
  bereik: { lengte: [350, 1400], breedte: [300, 800], hoogte: [300, 800] }, maxOverstek: 80,
});

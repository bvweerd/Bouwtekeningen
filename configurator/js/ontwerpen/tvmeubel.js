// TV-meubel: lage kast uit de kastfamilie (kast.js), standaard massief vuren
// (staanders, draaglatten, legplanken van planken, achterwand van verticale planken).
// Plaatmateriaal (limfog/multiplex met pocket holes) blijft als optie beschikbaar.
import { maakKast } from './kast.js';

export default maakKast({ // #45
  id: 'tvmeubel', naam: 'TV-meubel', sv: 'TV-bänk', categorie: 'Woonkamer',
  beschrijving: 'Lage, brede kast voor tv en apparatuur: open vakken, achterwand met kabelgat, op korte poten. Standaard massief vuren; plaatmateriaal kan ook.',
  std: { breedte: 1600, hoogte: 520, diepte: 400, kolommen: 3, rijen: 2, onderkant: 'poten', pootHoogte: 120, legplank: '21x118' },
  bereik: { breedte: [800, 2400], hoogte: [300, 750], diepte: [250, 600], kolommen: 6, rijen: 3 },
  kabelgat: true,
  lastPerM: 0.3, lastNaam: 'apparatuur (30 kg/m)',
  info: (p) => [['Kabels', p.achterwand ? 'boor een kabelgat Ø60 in de achterwand achter elk vak met apparatuur' : 'open achterkant: kabels kunnen er direct door']],
});

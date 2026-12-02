// Presets van de kastfamilie (zie kast.js).
import { maakKast } from './kast.js';

export const boekenkast = maakKast({ // #49
  id: 'boekenkast', naam: 'Boekenkast', sv: 'Bokhylla', categorie: 'Woonkamer',
  beschrijving: 'Open boekenkast met vaste legplanken en achterwand.',
  std: { breedte: 800, hoogte: 1800, diepte: 300, kolommen: 1, rijen: 6, onderkant: 'plint' },
  bereik: { breedte: [400, 1400], hoogte: [600, 2400], diepte: [200, 400], kolommen: 3 },
  lastPerM: 0.25, lastNaam: 'boeken (25 kg/m)',
  info: (p, wc) => [['Boeken', `± ${Math.round((wc / 1000) * 35 * p.kolommen * p.rijen)} boeken (paperback)`]],
});

export const vakkenkast = maakKast({ // #50
  id: 'vakkenkast', naam: 'Vakkenkast / kubuskast', sv: 'Kubhylla', categorie: 'Opbergen',
  beschrijving: 'Kast met vierkante vakken, voor manden of boeken. Ook liggend te gebruiken als lage kast.',
  std: { breedte: 1120, hoogte: 1120, diepte: 350, kolommen: 3, rijen: 3, onderkant: 'geen' },
  bereik: { breedte: [400, 1800], hoogte: [400, 2000], diepte: [250, 400] },
  info: (p, wc, hr) => [['Mand', `past: ${Math.round(wc - 10)} × ${Math.round(hr - 10)} mm`]],
});

export const nachtkastje = maakKast({ // #70
  id: 'nachtkastje', naam: 'Nachtkastje', sv: 'Sängbord', categorie: 'Slaapkamer & kinderkamer',
  beschrijving: 'Klein open kastje naast het bed, op poten.',
  std: { breedte: 450, hoogte: 550, diepte: 350, kolommen: 1, rijen: 2, onderkant: 'poten', pootHoogte: 150 },
  bereik: { breedte: [300, 700], hoogte: [400, 750], diepte: [250, 450], kolommen: 2, rijen: 3 },
  lastPerM: 0.1, lastNaam: 'boeken en lamp',
});

export const platenkast = maakKast({ // #51
  id: 'platenkast', naam: 'Platenkast (LP\'s)', sv: 'Skivhylla', categorie: 'Woonkamer',
  beschrijving: 'Kast voor vinyl LP\'s (315 × 315 mm): vakken van minimaal 330 mm hoog en 320 mm diep.',
  std: { breedte: 900, hoogte: 820, diepte: 360, kolommen: 2, rijen: 2, onderkant: 'poten', pootHoogte: 100 },
  bereik: { breedte: [400, 1800], hoogte: [420, 1800], diepte: [340, 420] },
  lastPerM: 0.45, lastNaam: 'LP\'s (45 kg/m)',
  info: (p, wc, hr) => [['LP\'s', hr >= 330 ? `± ${Math.round((wc / 1000) * 80 * p.kolommen * p.rijen)} platen` : 'vakken te laag voor LP\'s (min. 330 mm)']],
});

export const schoenenkast = maakKast({ // #30 (binnen)
  id: 'schoenenkast', naam: 'Schoenenkast (open)', sv: 'Skohylla', categorie: 'Opbergen',
  beschrijving: 'Open schoenenkast voor de hal; ondiepe vakken, eventueel zonder achterwand voor ventilatie.',
  std: { breedte: 800, hoogte: 900, diepte: 320, kolommen: 2, rijen: 4, onderkant: 'plint', achterwand: false },
  bereik: { breedte: [400, 1400], hoogte: [400, 1400], diepte: [250, 380] },
  lastPerM: 0.1, lastNaam: 'schoenen',
  info: (p, wc) => [['Paar schoenen', `± ${Math.floor(wc / 170) * p.kolommen * p.rijen}`]],
});

export const dressoir = maakKast({ // #46
  id: 'dressoir', naam: 'Dressoir / lage kast met deuren', sv: 'Skänk', categorie: 'Woonkamer',
  beschrijving: 'Lage kast met klampdeuren per kolom, binnen een legplank. Ook als tv-meubel met dichte vakken.',
  std: { breedte: 1500, hoogte: 800, diepte: 400, kolommen: 3, rijen: 2, onderkant: 'poten', pootHoogte: 120, legplank: '21x118', deuren: true },
  bereik: { breedte: [800, 2400], hoogte: [500, 1000], diepte: [300, 550], kolommen: 5, rijen: 3 },
  lastPerM: 0.3, lastNaam: 'servies (30 kg/m)',
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [boekenkast, vakkenkast, nachtkastje, platenkast, schoenenkast, dressoir];

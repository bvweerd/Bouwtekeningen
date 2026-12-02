// Wandmeubels: wandplank met houten consoles, kruidenrek / wandrek.
// Muur ligt op y = 0, het meubel steekt uit naar -y.
import { parseMaat } from '../catalogus.js';
import { norm } from '../kern/geo.js';

export const wandplank = { // #47
  id: 'wandplank', naam: 'Wandplank met consoles', sv: 'Vägghylla med konsoler', categorie: 'Woonkamer', buiten: false,
  beschrijving: 'Wandplank op houten consoles (muurdeel, draagarm en schoor van 45°). Consoles om de 60 cm.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 2400, stap: 10, standaard: 1000 },
    { id: 'plank', label: 'Plank', groep: 'Materiaal', type: 'keuze', standaard: '21x118', opties: ['21x118', '45x145', '45x195'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const { t: tp, w: D } = parseMaat(p.plank);
    const L = p.lengte, c = D <= 150 ? '21x43' : '21x69', { t: tc, w: wc } = parseMaat(c);
    const zs = 1500;                                        // onderkant plank (voorbeeldhoogte)
    const n = Math.max(2, Math.ceil(L / 600) + (L > 600 ? 0 : 0));
    const xs = Array.from({ length: n }, (_, i) => -L / 2 + 100 + (i * (L - 200)) / (n - 1));
    const armL = D - 10;
    const reach = armL - wc - 10;                          // horizontale reikwijdte schoor
    const bs = Math.min(40, Math.floor((reach - 8) * Math.SQRT1_2));   // breedte schoor (gerept)
    if (bs < 20) { b.melding('fout', 'Plank te smal voor een console met schoor.'); b.afgebroken = true; return; }
    const hMuur = wc + reach + 20;                         // muurdeel loopt 20 mm onder de schoor door
    for (const xc of xs) {
      const x0 = xc - tc / 2;
      b.blok({ naam: 'Console muurdeel', doorsnede: c, min: [x0, -wc, zs - hMuur], max: [x0 + tc, 0, zs] });
      b.blok({ naam: 'Console arm', doorsnede: c, afschuin: { richting: [0, 0, -1], maat: Math.round(wc * 0.3) },  min: [x0, -armL, zs - wc], max: [x0 + tc, -wc, zs] });
      // schoor 45°: van muurdeel (voorvlak y=-wc) naar onderkant arm (z = zs - wc)
      const s0 = zs - wc - reach;                          // onderkant schoor op het muurdeel (45°)
      const h45 = Math.SQRT2 * bs;                         // schoor gerept uit 21×43
      const poly = [[x0, -wc, s0], [x0, -wc, s0 + h45], [x0, -wc - reach + h45, zs - wc], [x0, -wc - reach, zs - wc]];
      b.deel({ naam: 'Console schoor', doorsnede: '21x43', poly, n: [1, 0, 0], as: norm([0, -1, 1]), lengte: Math.SQRT2 * reach + 0, hoekA: 45, hoekB: 45, opmerking: 'uiteinden 45°, één verticaal, één horizontaal', rip: bs, ripSneden: 1 });
      b.schroef({ pos: [xc, 0, zs - wc / 2], dir: [0, -1, 0], door: wc, ontvang: armL - wc, inslag: Math.min(40, armL - wc - 12), type: wc > 50 ? 'konstruktionsskruv5' : 'traskruv', label: 'muurdeel–arm (+ lijm)' });
      // schoor: lijm + een schroef door de arm (van boven, onder de plank) en door het muurdeel (van achteren)
      // op 70 % van de snede: daar is de schoor (45°) diep genoeg voor de schroefpunt
      const u = 0.7 * h45, ins = Math.max(10, Math.min(30, Math.floor(u - 4))), ty = wc + ins <= 60 ? 'traskruv' : 'konstruktionsskruv5';
      b.schroef({ pos: [xc, -wc - reach + u, zs], dir: [0, 0, -1], door: wc, ontvang: ins + 4, inslag: ins, type: ty, label: 'arm–schoor (+ lijm)' });
      b.schroef({ pos: [xc, 0, s0 + u], dir: [0, -1, 0], door: wc, ontvang: ins + 4, inslag: ins, type: ty, label: 'muurdeel–schoor (+ lijm)' });
      b.lijm += 3;
      b.schroef({ vanAchter: true, pos: [xc, -armL / 2 - wc / 2, zs + tp], dir: [0, 0, -1], door: tp, ontvang: wc, type: 'traskruv', label: 'plank–arm' });
    }
    b.blok({ naam: 'Plank', doorsnede: p.plank, min: [-L / 2, -D, zs], max: [L / 2, 0, zs + tp] });
    b.buiging({ naam: 'Plank (boeken 25 kg/m)', L: (L - 200) / (n - 1), t: tp, w: D, n: 1, P: 0.625 * 0.25 * ((L - 200) / (n - 1)) * 1.5 });
    b.melding('info', `Muurdeel van elke console met 2 pluggen + schroeven (5×60) aan de muur; gebruik een waterpas. Consoles om de ${Math.round((L - 200) / (n - 1))} mm.`);
    b.maat('voor', [-L / 2, 0, zs + tp], [L / 2, 0, zs + tp], 'h', 'boven', 0);
    b.maat('zij', [0, -D, zs + tp], [0, 0, zs + tp], 'h', 'boven', 0);
    b.infoRegel('Plank', `${L} × ${D} × ${tp} mm op ${n} consoles`);
    b.stap(`Zaag de consoledelen; schoor met beide uiteinden 45° (een verticaal, een horizontaal), uit 21×43 gerept op ${bs} mm.`);
    b.stap('Lijm en schroef per console: arm tegen het muurdeel (schroef van achteren), schoor ertussen (lijm + een schroef door arm en muurdeel).');
    b.stap('Schroef de consoles waterpas aan de muur en de plank van bovenaf op de armen.');
  },
};

function maakWandrek(preset) {
  const s = preset.std;
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten: false, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 1200, stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 200, max: 1000, stap: 10, standaard: s.hoogte },
      { id: 'planken', label: 'Legplanken', groep: 'Afmetingen', type: 'getal', min: 1, max: 6, stap: 1, standaard: s.planken },
      { id: 'diepte', label: 'Diepte (plankbreedte)', groep: 'Materiaal', type: 'keuze', standaard: s.diepte, opties: ['21x69', '21x95', '21x118'].map((m) => ({ waarde: m, label: m.split('x')[1] + ' mm' })) },
      { id: 'rand', label: 'Randje voor (tegen vallen)', groep: 'Materiaal', type: 'vink', standaard: s.rand },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
    ],
    groepen: () => ['planhyvlat'],
    bevMat: () => 'forzinkad',
    bouw(p, b) {
      const { t, w: D } = parseMaat(p.diepte);
      const B = p.breedte, H = p.hoogte, n = p.planken;
      const z0 = 0;
      for (const sx of [1, -1]) {
        const x0 = sx > 0 ? B / 2 - t : -B / 2;
        b.blok({ naam: 'Zijkant', doorsnede: p.diepte, min: [x0, -D, z0], max: [x0 + t, 0, z0 + H] });
      }
      const zs = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i * (H - t)) / (n - 1)));
      if (n > 1 && (H - t) / (n - 1) < 90) { b.melding('fout', 'Te veel planken voor deze hoogte.'); b.afgebroken = true; return; }
      for (const z of zs) {
        b.blok({ naam: 'Legplank', doorsnede: p.diepte, min: [-B / 2 + t, -D, z], max: [B / 2 - t, 0, z + t] });
        for (const sx of [1, -1]) for (const f of [0.3, 0.7]) b.gat({ pos: [sx * (B / 2 - 4), -D * f, z + t / 2], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blinde deuvel Ø6 + lijm (zijkant–legplank)' });
        b.lijm += 2;
        if (p.rand && z < H - t - 40) {
          b.blok({ naam: 'Randje', doorsnede: '15x27', min: [-B / 2 + t, -D, z + t], max: [B / 2 - t, -D + 15, z + t + 27] });
          for (const sx of [1, -1]) b.gat({ pos: [sx * (B / 2 - 4), -D + 7.5, z + t + 13.5], dir: [-sx, 0, 0], d: 6, L: t - 4 + 20, label: 'blinde deuvel Ø6 + lijm (zijkant–randje)' });
          b.lijm += 2;
        }
      }
      // ophanglat achter, onder de bovenste plank
      const zl = H - t - 43;
      b.blok({ naam: 'Ophanglat', doorsnede: '21x43', min: [-B / 2 + t, -21, zl], max: [B / 2 - t, 0, zl + 43] });
      for (const sx of [1, -1]) for (const dz of [-10, 10]) b.gat({ pos: [sx * (B / 2 - 4), -10.5, zl + 21.5 + dz], dir: [-sx, 0, 0], d: 6, L: t - 4 + 25, label: 'blinde deuvel Ø6 + lijm (zijkant–ophanglat)' });
      b.lijm += 2;
      b.buiging({ naam: 'Legplank (potjes/flessen 5 kg)', L: B - 2 * t, t, w: D, n: 1, P: 50 });
      if (preset.haken) {
        const nh = Math.max(3, Math.round(B / 120));
        for (let i = 0; i < nh; i++) {
          const x = -B / 2 + t + ((B - 2 * t) * (i + 0.5)) / nh;
          b.beslag({ id: 'verktygskrok', pos: [x, -D / 2, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [8, 8, 60], kleur: '#2a2a2a', label: 'haak', toelichting: 'haken onder de onderste plank (kopjes, pannenlappen)' });
        }
      }
      b.melding('info', 'Ophangen: door de ophanglat met 2 pluggen en schroeven in de muur.' + (preset.haken ? ' Schroef haken (S-haken / kroken) onder de onderste plank.' : ''));
      b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
      b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
      b.maat('zij', [0, -D, H], [0, 0, H], 'h', 'boven', 0);
      b.infoRegel('Buitenmaat', `${B} × ${D} × ${H} mm`);
      b.stap('Zaag zijkanten, planken, randjes en ophanglat op lengte en schuur alles (K120 → K180).');
      b.stap('Lijm en schroef de planken tussen de zijkanten (2 schroeven per kant, voorboren, koppen verzinken en eventueel stoppen met houtplugjes).');
      b.stap('Monteer de randjes en de ophanglat, werk af en hang op.');
    },
  };
}

export const kruidenrek = maakWandrek({ // #65
  id: 'kruidenrek', naam: 'Kruidenrek', sv: 'Kryddhylla', categorie: 'Keuken & eetkamer',
  beschrijving: 'Klein wandrekje voor kruidenpotjes, met randjes zodat er niets af valt.',
  std: { breedte: 400, hoogte: 450, planken: 3, diepte: '21x69', rand: true },
});

export const keukenwandrek = maakWandrek({ // #67
  id: 'keukenwandrek', naam: 'Keukenwandrek met haken', sv: 'Kökshylla med krokar', categorie: 'Keuken & eetkamer', haken: true,
  beschrijving: 'Open wandrek voor de keuken; haken onder de onderste plank voor kopjes, pannenlappen of snijplanken.',
  std: { breedte: 800, hoogte: 350, planken: 2, diepte: '21x118', rand: false },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [wandplank, kruidenrek, keukenwandrek];

// Generieke kist met deksel: liggende planken rond hoekpalen, bodem op regels
// (latten buiten / multiplex binnen), deksel van planken op dwarslatten, scharnieren.
import { verdeelPlanken } from './verdeel.js';
import { parseMaat } from '../catalogus.js';

const MATERIAAL_BUITEN = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['trall', 'tryckimpregnerat'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['panel', 'konstruktionsvirke'] },
};
const opt = (l) => l.map(([m, n]) => ({ waarde: m, label: `${m.replace('x', ' × ')} ${n}` }));

/** preset: {id,naam,sv,categorie,beschrijving,buiten,std:{lengte,breedte,hoogte,plank},bereik,zitten,veiligheid} */
export function maakKist(preset) {
  const s = preset.std, r = preset.bereik, buiten = !!preset.buiten;
  const planken = buiten ? [['28x120', 'trall'], ['28x145', 'trall'], ['22x95', 'trall'], ['22x120', 'baspanel'], ['22x145', 'baspanel']]
    : [['21x118', 'geschaafd grenen'], ['21x95', 'geschaafd grenen'], ['22x120', 'baspanel (ruw)'], ['22x145', 'baspanel (ruw)']];
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.lengte[0], max: r.lengte[1], stap: 10, standaard: s.lengte },
      { id: 'breedte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.breedte[0], max: r.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte (± ivm plankbreedte)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.hoogte[0], max: r.hoogte[1], stap: 10, standaard: s.hoogte },
      { id: 'deksel', label: 'Deksel met scharnieren', groep: 'Afmetingen', type: 'vink', standaard: true },
      ...(buiten ? [{ id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL_BUITEN).map(([waarde, m]) => ({ waarde, label: m.label })) }] : []),
      { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: s.plank, opties: opt(planken) },
      ...(buiten ? [{ id: 'bevMat', label: 'Schroeven', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] }] : []),
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: buiten ? 'traolja' : 'mobelolja' },
    ],
    groepen: (p) => (buiten ? MATERIAAL_BUITEN[p.materiaal].groepen : ['planhyvlat', 'panel', 'konstruktionsvirke']),
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwKist(p, b, preset); },
  };
}

function bouwKist(p, b, preset) {
  const buiten = !!preset.buiten;
  const { t, w } = parseMaat(p.plank);
  const pp = 45, paal = '45x45';
  const groepPaal = buiten ? ['tryckimpregnerat', 'konstruktionsvirke'] : ['konstruktionsvirke'];
  const L = p.lengte, B = p.breedte;
  const rijen = Math.max(1, Math.round(p.hoogte / w));
  const hb = rijen * w;
  if (Math.abs(hb - p.hoogte) > 5) b.melding('info', `Hoogte afgerond op ${rijen} planken: ${hb} mm.`);
  const xi = L / 2 - t, yi = B / 2 - t;
  if (xi - pp < 80 || yi - pp < 80) { b.melding('fout', 'Kist te klein.'); b.afgebroken = true; return; }
  const schroef = t <= 28 && buiten ? 'trallskruv' : 'traskruv';
  const dz = w >= 95 ? [0.27, 0.73] : [0.5];

  // ---- hoekpalen + wanden ----
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
    b.blok({ naam: 'Hoekpaal', doorsnede: paal, groepen: groepPaal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, hb] });
  }
  for (let r = 0; r < rijen; r++) {
    const z = r * w;
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yi : -B / 2;
      b.blok({ naam: 'Wandplank lang', doorsnede: p.plank, min: [-L / 2, y0, z], max: [L / 2, y0 + t, z + w] });
      const x0 = s > 0 ? xi : -L / 2;
      b.blok({ naam: 'Wandplank kort', doorsnede: p.plank, min: [x0, -yi, z], max: [x0 + t, yi, z + w] });
      for (const e of [1, -1]) for (const f of dz) {
        b.schroef({ pos: [e * (xi - pp / 2), s * B / 2, z + f * w], dir: [0, -s, 0], door: t, ontvang: pp, type: schroef, label: 'wand–hoekpaal' });
        b.schroef({ pos: [s * L / 2, e * (yi - pp / 2), z + f * w], dir: [-s, 0, 0], door: t, ontvang: pp, type: schroef, label: 'wand–hoekpaal' });
      }
    }
  }
  // ---- bodem ----
  const rs = 45;
  const xb = xi - pp;                                      // tussen de hoekpalen
  for (const s of [1, -1]) {
    const y0 = s > 0 ? yi - rs : -yi;
    b.blok({ naam: 'Bodemregel', doorsnede: '45x45', groepen: groepPaal, min: [-xb, y0, 0], max: [xb, y0 + rs, rs] });
    for (const x of [-xb + 40, 0, xb - 40]) b.schroef({ pos: [x, s * B / 2, rs / 2], dir: [0, -s, 0], door: t, ontvang: rs, type: schroef, label: 'wand–bodemregel' });
  }
  if (buiten) {
    const lat = '28x120', { t: tl, w: wl } = parseMaat(lat);
    for (const q of verdeelPlanken(-xb, xb, wl, 10)) {
      const x0 = q.a0, wq = q.a1 - q.a0;
      b.blok({ naam: 'Bodemlat', doorsnede: lat, groepen: ['trall', 'tryckimpregnerat', 'panel'], rip: q.rip, ripSneden: 1, min: [x0, -yi, rs], max: [x0 + wq, yi, rs + tl] });
      for (const s of [1, -1]) b.schroef({ pos: [x0 + wq / 2, s * (yi - rs / 2), rs + tl], dir: [0, 0, -1], door: tl, ontvang: rs, type: 'trallskruv', label: 'bodemlat–regel' });
    }
  } else {
    b.plaat({ naam: 'Bodem', soort: 'plywood', dikte: 12, min: [-xb, -yi, rs], max: [xb, yi, rs + 12] });
    for (const s of [1, -1]) for (const x of [-xb + 40, 0, xb - 40]) b.schroef({ pos: [x, s * (yi - rs / 2), rs + 12], dir: [0, 0, -1], door: 12, ontvang: rs, type: 'traskruv', label: 'bodem–regel' });
  }

  // ---- deksel ----
  if (p.deksel) {
    const ov = 15, gap = buiten ? 5 : 2;
    const Bd = B + 2 * ov;
    const n = Math.max(2, Math.ceil((Bd + gap) / (w + gap)));
    const wEcht = (Bd - (n - 1) * gap) / n;
    const lat = buiten ? '45x45' : '21x69';
    const { t: tla, w: wla } = parseMaat(lat);
    const hl = buiten ? tla : wla;                          // hoogte dwarslat onder het deksel
    const dx = xb - 40;
    const latX = L > (preset.zitten ? 600 : 1000) ? [-dx, 0, dx] : [-dx, dx];   // zitkist: middenregel eerder
    const latLen = 2 * (yi - 8);
    b.begin('Deksel', 'planken op dekselregels, scharnieren aan de achterkant');
    for (const x of latX) {
      const x0 = x - (buiten ? tla : tla) / 2;
      if (buiten) b.blok({ naam: 'Dekselregel', doorsnede: lat, groepen: groepPaal, min: [x0, -latLen / 2, hb - hl], max: [x0 + tla, latLen / 2, hb] });
      else b.blok({ naam: 'Dekselregel', doorsnede: lat, min: [x0, -latLen / 2, hb - hl], max: [x0 + tla, latLen / 2, hb] });
    }
    for (let i = 0; i < n; i++) {
      const y0 = -Bd / 2 + i * (wEcht + gap);
      const rip = Math.abs(wEcht - w) > 0.01 ? wEcht : undefined;
      if (rip && rip > w) { b.melding('fout', 'Dekselplanken te smal.'); break; }
      b.blok({ naam: 'Dekselplank', doorsnede: p.plank, min: [-L / 2 - ov, y0, hb], max: [L / 2 + ov, y0 + wEcht, hb + t], rip, ripSneden: rip ? 1 : 0 });
      // schroef in het deel van de plank dat boven de dekselregel ligt
      // 2 schroeven per regel (over de breedte van de plank), alleen boven de regel
      const lo = Math.max(y0 + 8, -latLen / 2 + 9), hi = Math.min(y0 + wEcht - 8, latLen / 2 - 9);
      // 2 schroeven binnen het deel van de plank dat op de regel ligt (lo..hi), bij voorkeur op 28 % en 72 % van de plank
      const clamp = (y) => Math.min(hi, Math.max(lo, y));
      let ya2 = clamp(y0 + wEcht * 0.28), yb2 = clamp(y0 + wEcht * 0.72);
      if (yb2 - ya2 < 16) { ya2 = Math.max(lo, (lo + hi) / 2 - 8); yb2 = Math.min(hi, ya2 + 16); }
      const yss = hi - lo < 0 ? [] : hi - lo < 16 ? [(lo + hi) / 2] : [ya2, yb2];
      if (!yss.length) b.melding('fout', 'Dekselplank ligt niet boven de dekselregels.');
      else for (const x of latX) for (const ys of yss) b.schroef({ pos: [x, ys, hb + t], dir: [0, 0, -1], door: t, ontvang: hl, type: schroef, label: 'dekselplank–regel' });
    }
    b.eind();
    const nS = L > 1000 ? 3 : 2;
    b.artikel(buiten ? 'tgangjarn' : 'gangjarn75', nS, 'deksel aan de achterwand');
    b.buiging({ naam: preset.zitten ? 'Dekselplank (iemand zit erop)' : 'Dekselplank (leunen)', L: latX.length === 3 ? dx : 2 * dx, t, w: wEcht, n: 2, P: preset.zitten ? 1000 : 500 });
    if (preset.veiligheid) b.melding('let op', preset.veiligheid);
  }
  const liter = Math.round(((2 * xi) * (2 * yi) * (hb - rs)) / 1e6);
  b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${B} × ${hb + (p.deksel ? t : 0)} mm`);
  b.infoRegel('Inhoud', `± ${liter} liter`);

  b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, hb], 'v', 'links', 0);
  b.maat('zij', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'onder', 0);

  b.stap('Zaag wandplanken, hoekpalen, bodemregels en dekseldelen op lengte. Korte wandplanken zijn 2 × plankdikte korter dan de diepte.');
  b.stap('Schroef per korte zijde de planken op twee hoekpalen (2 schroeven per plank per paal, voorboren).');
  b.stap('Zet de korte zijden rechtop en schroef de lange wandplanken eraan; controleer de diagonalen.');
  b.stap(`Schroef de bodemregels tegen de onderste plank en leg de ${buiten ? 'bodemlatten (spleet voor afwatering)' : 'bodemplaat'} erop.`);
  if (p.deksel) b.stap('Deksel: leg de planken met de goede kant naar beneden, schroef de dekselregels erop (zo dat ze precies binnen de wanden vallen) en monteer de scharnieren aan de achterkant.');
}

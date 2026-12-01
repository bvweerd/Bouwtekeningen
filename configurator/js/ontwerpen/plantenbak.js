// Plantenbak / moestuinbak (odlingslåda): liggende planken rond hoekpalen,
// tussenpalen bij lange zijden, optioneel verhoogd op poten met latten-bodem.
import { verdeelPlanken } from './verdeel.js';
import { parseMaat } from '../catalogus.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['trall', 'tryckimpregnerat'] },
  gran: { label: 'Onbehandeld vuren (gaat ± 5–8 jaar mee)', groepen: ['panel', 'konstruktionsvirke'] },
};

export default {
  id: 'plantenbak',
  naam: 'Plantenbak / moestuinbak',
  sv: 'Odlingslåda / pallkrage-stil',
  buiten: true,
  beschrijving: 'Moestuinbak van liggende planken rond hoekpalen. Op de grond (open bodem) of verhoogd op poten op werkhoogte, met een bodem van latten.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 3000, stap: 50, standaard: 1200 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1200, stap: 10, standaard: 800, hint: 'max ± 1200: anders kun je het midden niet bereiken' },
    { id: 'rijen', label: 'Aantal plankrijen', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 3, hint: 'bepaalt de hoogte van de bak' },
    { id: 'verhoogd', label: 'Verhoogd op poten', groep: 'Afmetingen', type: 'vink', standaard: false },
    { id: 'werkhoogte', label: 'Hoogte bovenkant', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 800, zichtbaar: (p) => p.verhoogd, hint: 'rugvriendelijk: 750–850' },
    { id: 'afdekrand', label: 'Afdekrand (verstek)', groep: 'Afmetingen', type: 'vink', standaard: true, hint: 'brede rand bovenop: netter, beschermt de kopse kanten, handig om op te zitten' },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: '28x145', opties: [
      ['28x145', 'trall'], ['28x120', 'trall'], ['34x145', 'trall'], ['22x95', 'trall'], ['45x145', 'regel (zwaar)'], ['22x145', 'baspanel (onbehandeld)'], ['22x120', 'baspanel (onbehandeld)']].map(([m, l]) => ({ waarde: m, label: `${m.replace('x', ' × ')} ${l}` })) },
    { id: 'paal', label: 'Hoekpalen / poten', groep: 'Materiaal', type: 'keuze', standaard: '45x45', opties: [{ waarde: '45x45', label: '45 × 45 mm' }, { waarde: '70x70', label: '70 × 70 mm' }, { waarde: '95x95', label: '95 × 95 mm' }] },
    { id: 'bevMat', label: 'Schroeven', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const { t, w } = parseMaat(p.plank);
    const { t: pp } = parseMaat(p.paal);
    const L = p.lengte, B = p.breedte;
    const hb = p.rijen * w;                          // hoogte bak
    const H = p.verhoogd ? Math.max(p.werkhoogte, hb + 250) : hb;
    if (p.verhoogd && p.werkhoogte < hb + 250) b.melding('info', `Hoogte verhoogd naar ${H} mm (bak ${hb} mm + minimaal 250 mm poot).`);
    const z0 = H - hb;                                // onderkant bak
    const xi = L / 2 - t, yi = B / 2 - t;             // binnenkant planken
    if (xi - pp < 60 || yi - pp < 60) { b.melding('fout', 'Bak te klein voor deze palen.'); b.afgebroken = true; return; }
    const schroefType = t <= 28 ? 'trallskruv' : 'konstruktionsskruv5';

    // ---- palen: hoeken + tussenpalen ----
    const nLang = Math.max(0, Math.ceil((2 * (xi - pp)) / 900) - 1);
    const nKort = Math.max(0, Math.ceil((2 * (yi - pp)) / 900) - 1);
    const xsMid = Array.from({ length: nLang }, (_, i) => -xi + pp + ((i + 1) * (2 * (xi - pp))) / (nLang + 1) - pp / 2);
    const ysMid = Array.from({ length: nKort }, (_, i) => -yi + pp + ((i + 1) * (2 * (yi - pp))) / (nKort + 1) - pp / 2);
    const paalH = H;
    const palen = []; // voor bodemregels: x-bereiken langs de lange zijden
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
      b.blok({ naam: p.verhoogd ? 'Poot (hoek)' : 'Hoekpaal', doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
    }
    for (const x0 of xsMid) for (const sy of [1, -1]) {
      const y0 = sy > 0 ? yi - pp : -yi;
      b.blok({ naam: p.verhoogd ? 'Poot (midden)' : 'Tussenpaal', doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
      palen.push(x0);
    }
    for (const y0 of ysMid) for (const sx of [1, -1]) {
      const x0 = sx > 0 ? xi - pp : -xi;
      b.blok({ naam: p.verhoogd ? 'Poot (midden)' : 'Tussenpaal', doorsnede: p.paal, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, paalH] });
    }

    // ---- planken ----
    const paalXlang = [xi - pp / 2, -(xi - pp / 2), ...xsMid.map((x) => x + pp / 2)];
    const paalYkort = [yi - pp / 2, -(yi - pp / 2), ...ysMid.map((y) => y + pp / 2)];
    const nSchroef = w >= 95 ? [0.27, 0.73] : [0.5];
    for (let r = 0; r < p.rijen; r++) {
      const z = z0 + r * w;
      for (const s of [1, -1]) {
        const y0 = s > 0 ? yi : -B / 2;
        b.blok({ naam: 'Zijplank lang', doorsnede: p.plank, min: [-L / 2, y0, z], max: [L / 2, y0 + t, z + w] });
        for (const x of paalXlang) for (const f of nSchroef) b.schroef({ vanAchter: true, pos: [x, s * B / 2, z + f * w], dir: [0, -s, 0], door: t, ontvang: pp, type: schroefType, label: 'zijplank–paal' });
        const x0 = s > 0 ? xi : -L / 2;
        b.blok({ naam: 'Zijplank kort', doorsnede: p.plank, min: [x0, -yi, z], max: [x0 + t, yi, z + w] });
        for (const y of paalYkort) for (const f of nSchroef) b.schroef({ vanAchter: true, pos: [s * L / 2, y, z + f * w], dir: [-s, 0, 0], door: t, ontvang: pp, type: schroefType, label: 'zijplank–paal' });
      }
    }

    // ---- afdekrand met verstekhoeken (20 mm overstek naar buiten) ----
    if (p.afdekrand) {
      const ra = '28x120', ov = 20, wr = 120, Xo = L / 2 + ov, Yo = B / 2 + ov, Xi = Xo - wr, Yi = Yo - wr;
      const rand = (naam, pts, as, Lr) => b.deel({ naam, doorsnede: ra, groepen: ['trall', 'tryckimpregnerat', 'konstruktionsvirke'], poly: pts.map(([x, y]) => [x, y, H]), n: [0, 0, 1], as, lengte: Lr, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, randen afronden' });
      rand('Afdekrand lang', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
      rand('Afdekrand lang', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
      rand('Afdekrand kort', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
      rand('Afdekrand kort', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
      // per paal en per randstuk 2 schroeven, binnen paal én randstuk (niet op de verstekvoeg), min. 20 mm uit elkaar
      const randen = [
        { y0: Yi, y1: Yo, kant: 'lang', s: 1 }, { y0: -Yo, y1: -Yi, kant: 'lang', s: -1 },
        { x0: Xi, x1: Xo, kant: 'kort', s: 1 }, { x0: -Xo, x1: -Xi, kant: 'kort', s: -1 },
      ];
      const inRand = (r, x, y) => (r.kant === 'lang'
        ? y > r.y0 + 6 && y < r.y1 - 6 && Math.abs(x) - Xi < Math.abs(y) - Yi - 6 && Math.sign(y) === r.s
        : x > r.x0 + 6 && x < r.x1 - 6 && Math.abs(y) - Yi < Math.abs(x) - Xi - 6 && Math.sign(x) === r.s);
      const palenXY = [...paalXlang.flatMap((x) => [[x, yi - pp / 2], [x, -(yi - pp / 2)]]), ...paalYkort.filter((y) => Math.abs(y) < yi - pp).flatMap((y) => [[xi - pp / 2, y], [-(xi - pp / 2), y]])];
      for (const [cx, cy] of palenXY) for (const r of randen) {
        const kand = [];
        for (let dx = -pp / 2 + 7; dx <= pp / 2 - 7; dx += 4) for (let dy = -pp / 2 + 7; dy <= pp / 2 - 7; dy += 4) if (inRand(r, cx + dx, cy + dy)) kand.push([cx + dx, cy + dy]);
        if (!kand.length) continue;
        let paar = null;
        for (const p1 of kand) for (const p2 of kand) if (Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) >= 20 && (!paar || Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < Math.hypot(paar[0][0] - paar[1][0], paar[0][1] - paar[1][1]))) paar = [p1, p2];
        for (const [x, y] of paar ?? [kand[Math.floor(kand.length / 2)]]) b.schroef({ vanAchter: true, pos: [x, y, H + 28], dir: [0, 0, -1], door: 28, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'afdekrand–paal (+ lijm)' });
      }
      b.lijm += 4;
    }

    // ---- bodem (verhoogd) ----
    if (p.verhoogd) {
      const rs = 45; // bodemregel 45x45
      const grenzen = [-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c);
      for (const s of [1, -1]) for (let i = 0; i < grenzen.length; i += 2) {
        const a0 = grenzen[i], a1 = grenzen[i + 1];
        if (a1 - a0 < 60) continue;
        const y0 = s > 0 ? yi - rs : -yi;
        b.blok({ naam: 'Bodemregel', doorsnede: '45x45', min: [a0, y0, z0], max: [a1, y0 + rs, z0 + rs] });
        const n = Math.max(2, Math.round((a1 - a0) / 250));
        for (let k = 0; k < n; k++) b.schroef({ vanAchter: true, pos: [a0 + 30 + (k * (a1 - a0 - 60)) / (n - 1), s * B / 2, z0 + rs / 2], dir: [0, -s, 0], door: t, ontvang: rs, type: 'konstruktionsskruv5', label: 'zijplank–bodemregel' });
      }
      // latten dwars, niet ter plaatse van palen
      const { t: tlat, w: wlat } = parseMaat('28x120');
      const latGroep = ['trall', 'tryckimpregnerat', 'panel', 'konstruktionsvirke'];
      const spleet = 10;
      const vrij = [];
      for (let i = 0; i < grenzen.length; i += 2) vrij.push([grenzen[i], grenzen[i + 1]]);
      let nLat = 0;
      for (const [a0, a1] of vrij) {
        if (a1 - a0 < 60) continue;
        for (const q of verdeelPlanken(a0, a1, wlat, spleet)) {
          const x0 = q.a0, wq = q.a1 - q.a0;
          b.blok({ naam: 'Bodemlat', doorsnede: '28x120', groepen: latGroep, rip: q.rip, ripSneden: 1, min: [x0, -yi, z0 + rs], max: [x0 + wq, yi, z0 + rs + tlat] });
          for (const s of [1, -1]) b.schroef({ pos: [x0 + wq / 2, s * (yi - rs / 2), z0 + rs + tlat], dir: [0, 0, -1], door: tlat, ontvang: rs, type: 'trallskruv', label: 'bodemlat–bodemregel' });
          nLat++;
        }
      }
      // sterkte bodemlat onder natte aarde (gelijkmatige last → equivalente puntlast 0,625·q·L)
      const spanLat = 2 * yi - rs;
      const q = 1800 * 9.81 * (hb / 1000) * (wlat / 1e6); // N/mm
      b.buiging({ naam: 'Bodemlat onder natte aarde', L: spanLat, t: tlat, w: wlat, n: 1, P: 0.625 * q * spanLat });
      // de bodemregel is elke 25 cm aan de zijplank geschroefd: de onderste zijplank
      // (op zijn kant) draagt de halve aardlast over het veld tussen twee palen
      const veldB = Math.max(...vrij.map(([a0, a1]) => a1 - a0)) + pp;
      const qLang = (1800 * 9.81 * (hb / 1000) * (yi / 1000)) / 1000; // N/mm langs de zijde
      b.buiging({ naam: 'Onderste zijplank op zijn kant (gewicht aarde)', L: veldB, t: w, w: t, n: 1, P: 0.625 * qLang * veldB });
      b.infoRegel('Bodem', `${nLat} latten met ${spleet} mm spleet (afwatering); leg worteldoek erop`);
    }

    // ---- gronddruk op de zijplanken ----
    const veld = Math.max(...[-xi + pp, ...xsMid.flatMap((x) => [x, x + pp]), xi - pp].sort((a, c) => a - c).map((x, i, a) => (i ? x - a[i - 1] : 0)));
    const pOnder = 0.5 * 1800 * 9.81 * (hb / 1000) / 1e6; // N/mm² (actieve gronddruk, natte aarde)
    b.buiging({ naam: 'Onderste zijplank (gronddruk)', L: veld + pp, t, w, n: 1, P: 0.625 * pOnder * w * (veld + pp) });

    const liter = Math.round(((2 * xi) * (2 * yi) * hb) / 1e6);
    b.infoRegel('Buitenmaat (L × B × H)', p.afdekrand ? `${L + 40} × ${B + 40} × ${H + 28} mm (incl. afdekrand)` : `${L} × ${B} × ${H} mm`);
    b.infoRegel('Inhoud', `± ${liter} liter aarde (${(liter / 50).toFixed(0)} zakken van 50 l)`);
    if (p.materiaal === 'tryck') b.melding('info', 'Tip: bekleed de binnenkant van de zijwanden met plastic folie of worteldoek (niet de bodem): het hout blijft droger en gaat langer mee.');
    if (p.verhoogd && pp < 70) b.melding('let op', 'Verhoogde bak met 45×45 poten: met natte aarde wordt het zwaar – 70×70 of 95×95 is steviger.');

    // ---- maten ----
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    if (p.verhoogd) b.maat('voor', [-L / 2, 0, z0], [-L / 2, 0, H], 'v', 'links', 1);
    b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
    b.maat('boven', [-L / 2, -B / 2, 0], [-L / 2, B / 2, 0], 'v', 'links', 0);

    b.stap('Zaag de zijplanken en palen op lengte. Korte zijplanken zijn 2 × plankdikte korter dan de breedte.');
    b.stap('Schroef per korte zijde de planken op twee hoekpalen (2 schroeven per plank per paal, voorboren bij de kopse kant).');
    b.stap('Zet de twee korte zijden rechtop en schroef de lange zijplanken eraan. Controleer haaksheid met de diagonalen.');
    if (nLang || nKort) b.stap('Schroef de tussenpalen vast aan de binnenkant van de lange (en brede) zijden.');
    if (p.afdekrand) b.stap('Zaag de afdekrand met verstekhoeken van 45° (proefhoek eerst), en schroef hem op de palen met 20 mm overstek naar buiten. Rond de randen af.');
    if (p.verhoogd) b.stap('Schroef de bodemregels aan de binnenkant tegen de onderste plank, leg de bodemlatten erop met 10 mm spleet en schroef ze vast. Leg worteldoek op de bodem.');
    else b.stap('Zet de bak op een vlakke ondergrond; tegen woelmuizen eventueel gaas onder de bak.');
  },
};

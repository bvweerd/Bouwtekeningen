// Ligbed (solsäng) met verstelbare rug.
//  - frame: zijbalken 45x145 buiten, kopbalken ertussen, poten 70x70 in de hoeken (van binnenuit
//    door de poot in balk en kopbalk geschroefd: geen schroefkop aan de buitenkant)
//  - vast ligvlak: latten 22x95 op latregels 45x45 (van onderaf door de latregel)
//  - rugdeel: twee rugregels 45x70 met latten, scharnierend op een slotbout door zijbalk + vulklos
//  - steunbeugel: twee armen 45x45 met een dwarsregel, scharnierend aan de zijbalk; de dwarsregel
//    valt achter een nokklos onder de rugregels (standen 20°, 40°, 60°); plat: beugel ligt op de grond
import { parseMaat } from '../kern/catalogus.js';
import { verdeling } from '../bouwstenen/basis.js';
import { rad } from '../kern/geo.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
const STANDEN = [20, 40, 60];

export default {
  id: 'ligbed', naam: 'Ligbed met verstelbare rug', sv: 'Solsäng', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Ligbed voor de tuin met lattenbodem en een rug die je in drie standen (20°, 40°, 60°) of plat zet. De steunbeugel valt achter nokklossen onder de rug.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 2100, stap: 10, standaard: 1950 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 800, stap: 10, standaard: 680 },
    { id: 'hoogte', label: 'Hoogte ligvlak', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 280, max: 450, stap: 10, standaard: 340, hint: 'met kussen ± 8 cm hoger' },
    { id: 'rugLengte', label: 'Lengte rugdeel', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 650, max: 800, stap: 10, standaard: 700 },
    { id: 'rugstand', label: 'Stand van de rug', groep: 'Afmetingen', type: 'keuze', standaard: '40', opties: [{ waarde: '0', label: 'plat' }, ...STANDEN.map((a) => ({ waarde: String(a), label: `${a}°` }))] },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, Yo = p.breedte / 2, Yi = Yo - 45, zL = p.hoogte, Lr = p.rugLengte;
    const lat = p.materiaal === 'tryck' ? '28x120' : '34x70', { t: tl, w: wl } = parseMaat(lat);   // 22×95 is te slap over ± 550 mm
    const zR = zL - tl - 70;                            // onderkant rugregels (plat): bovenkant hoofdpoten en kopbalk
    if (zR - 95 < 80) { b.melding('fout', 'Ligvlak te laag voor dit frame.'); b.afbreken(); return; }
    const xK = -L / 2;                                  // hoofdeinde
    const xh = xK + 70 + 5 + Lr - 40;                   // scharnier rug (rug begint 5 mm na de hoofdpoten)
    const zh = zL - tl - 35;                            // hart rugregel als de rug plat ligt
    const qx = -0.357 * Lr, qz = -50, lA = 0.5 * Lr;     // draaipunt steunbeugel t.o.v. het scharnier, armlengte
    const Q = [xh + qx, zh + qz];
    // plat: beugel naar het voeteneinde geklapt, dwarsregel op de grond
    const sinP = Math.min(1, (Q[1] - 22.5) / lA), Cplat = [Q[0] + lA * Math.sqrt(1 - sinP * sinP), 22.5];
    const xM = Math.max(xh + 150, Cplat[0] + 22.5 + 15), xV = L / 2 - 45;   // middenpoot, binnenkant voeteneinde

    // ---- frame ----
    b.begin('Frame', 'zijbalken, kopbalken en poten; van binnenuit door de poten geschroefd');
    for (const s of [1, -1]) b.blok({ naam: 'Zijbalk', doorsnede: '45x145', min: [-L / 2, s > 0 ? Yi : -Yo, zL - 145], max: [L / 2, s > 0 ? Yo : -Yi, zL], afschuin: [{ richting: [-1, 0, -1], maat: 20 }, { richting: [1, 0, -1], maat: 20 }] });
    b.blok({ naam: 'Kopbalk hoofdeinde', doorsnede: '45x95', min: [xK, -Yi, zR - 95], max: [xK + 45, Yi, zR] });
    b.blok({ naam: 'Kopbalk voeteneinde', doorsnede: '45x145', min: [xV, -Yi, zL - 145], max: [L / 2, Yi, zL] });
    const poot = (naam, x0, top, kop) => {
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Yi - 70 : -Yi;
        b.blok({ naam, doorsnede: '70x70', min: [x0, y0, 0], max: [x0 + 70, y0 + 70, top] });
        const lo = zL - 145, zs = top - lo >= 70 ? [[x0 + 20, lo + 20], [x0 + 50, top - 20]] : [[x0 + 20, (lo + top) / 2], [x0 + 50, (lo + top) / 2]];
        for (const [x, z] of zs) b.schroef({ pos: [x, s * (Yi - 70), z], dir: [0, s, 0], door: 70, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: `poot–zijbalk (van binnenuit)` });
        if (kop) for (const z of kop.z) b.schroef({ pos: [kop.x, s * (Yi - 35), z], dir: [kop.dir, 0, 0], door: 70, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'poot–kopbalk (van binnenuit)' });
      }
    };
    poot('Poot hoofdeinde', xK + 45, zR, { x: xK + 115, dir: -1, z: [zR - 73, zR - 23] });
    poot('Poot voeteneinde', xV - 70, zL - tl - 45, { x: xV - 70, dir: 1, z: [zL - 120, zL - 85] });
    poot('Middenpoot', xM, zL - tl - 45, null);
    b.eind();

    // ---- vast ligvlak ----
    const xl0 = xh + 80;                                  // vrij van het draaiende rugdeel
    for (const s of [1, -1]) {
      const y0 = s > 0 ? Yi - 45 : -Yi;
      b.blok({ naam: 'Latregel', doorsnede: '45x45', min: [xl0, y0, zL - tl - 45], max: [xV, y0 + 45, zL - tl] });
      const n = Math.max(3, Math.round((xV - xl0) / 350));
      for (let i = 0; i < n; i++) b.schroef({ pos: [xl0 + 40 + (i * (xV - xl0 - 80)) / (n - 1), s * (Yi - 45), zL - tl - 22.5], dir: [0, s, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'latregel–zijbalk (van binnenuit + lijm)' });
    }
    const vast = verdeling(xl0, xV, wl, 20, 'gelijk');
    for (const q of vast) {
      b.blok({ naam: 'Lat', doorsnede: lat, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, -Yi, zL - tl], max: [q.a1, Yi, zL] });
      for (const s of [1, -1]) b.schroef({ vanAchter: true, paar: true, pos: [(q.a0 + q.a1) / 2, s * (Yi - 22.5), zL], dir: [0, 0, -1], door: tl, ontvang: 45, type: 'trallskruv', label: 'lat–latregel (van onderaf)' });
    }

    // ---- rugdeel ----
    const al = rad(+p.rugstand);
    const u = [-Math.cos(al), 0, Math.sin(al)], nn = [Math.sin(al), 0, Math.cos(al)];
    const W = (a, n2, y) => [xh + a * u[0] + n2 * nn[0], y, zh + a * u[2] + n2 * nn[2]];
    const yR = Yi - 45;                                   // binnenkant vulklos / buitenkant rugregel
    b.begin('Rugdeel', 'twee rugregels met latten; scharniert op slotbouten, nokklossen voor de standen');
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR - 45 : -yR;
      // ronde kop om de scharnierbout (R 35): draait vrij en heeft geen scherpe hoek
      // middelpunt 10 mm achter de bout: 45 mm hout achter de bout (≥ 4·d), draaicirkel 45 i.p.v. 57 mm
      const kop = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / 8; return W(-10 + 35 * Math.cos(t), 35 * Math.sin(t), y0); });
      b.deel({ naam: 'Rugregel', doorsnede: '45x70', poly: [W(Lr, -35, y0), W(Lr, 35, y0), ...kop], n: [0, 1, 0], as: u, lengte: Lr + 45, opmerking: 'kop bij het scharnier rond (R 35)' });
    }
    const rugLat = verdeling(-25, Lr - 5, wl, 20, 'gelijk');
    for (const q of rugLat) {
      const yl = q.a0 < Math.hypot(50, 35) + 2 ? yR : Yi - 5;   // bij het scharnier: vrij van de vulklos
      b.deel({ naam: 'Lat rug', doorsnede: lat, rip: q.rip, ripSneden: q.rip ? 1 : 0, poly: [W(q.a0, 35, -yl), W(q.a1, 35, -yl), W(q.a1, 35, yl), W(q.a0, 35, yl)], n: nn, as: [0, 1, 0], lengte: 2 * yl, opmerking: yl === yR ? 'korter: draait langs de vulklossen' : undefined });
      const am = (q.a0 + q.a1) / 2, da = (q.a1 - q.a0) >= 60 ? [-14, 14] : [0];
      for (const s of [1, -1]) for (const d of da) b.schroef({ pos: W(Math.max(am + d, 4), -35, s * (yR - 22.5)), dir: nn, door: 70, ontvang: tl, inslag: tl - 6, type: 'konstruktionsskruv5', label: 'rugregel–lat (van onderaf)' });
    }
    // nokklossen onder de rugregels: de dwarsregel van de steunbeugel valt erachter
    const aVan = (deg) => {
      const r = rad(deg), uu = [-Math.cos(r), Math.sin(r)], n2 = [Math.sin(r), Math.cos(r)];
      const C = (a) => [xh + a * uu[0] - 57.5 * n2[0], zh + a * uu[1] - 57.5 * n2[1]];
      let lo = 0, hi = Lr;                                // afstand tot Q neemt toe met a
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; const c = C(m); if (Math.hypot(c[0] - Q[0], c[1] - Q[1]) < lA) lo = m; else hi = m; }
      return lo;
    };
    for (const st of STANDEN) {
      const a = aVan(st);
      if (a + 22.5 + 1 + 21 > Lr) { b.melding('fout', `Rugdeel te kort voor de stand ${st}°.`); continue; }
      for (const s of [1, -1]) {
        const y0 = s > 0 ? yR - 44 : -yR + 1;
        b.deel({ naam: 'Nokklos', doorsnede: p.materiaal === 'tryck' ? '28x45' : '21x43', groepen: p.materiaal === 'tryck' ? ['tryckimpregnerat'] : ['planhyvlat'], poly: [W(a + 23.5, -35, y0), W(a + 23.5, -35, y0 + 43), W(a + 23.5, -75, y0 + 43), W(a + 23.5, -75, y0)], n: u, as: nn, lengte: 40, opmerking: `stand ${st}°` });
        b.schroef({ pos: W(a + 34, -75, s * (yR - 22.5)), dir: nn, door: 40, ontvang: 70, inslag: 30, type: 'konstruktionsskruv5', label: 'nokklos–rugregel (+ lijm)' });
      }
      b.lijmen(2);
    }
    b.eind();
    // scharnier: vulklos tegen de zijbalk, slotbout door zijbalk + vulklos + rugregel
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR : -Yi;
      b.blok({ naam: 'Vulklos scharnier', doorsnede: '45x70', min: [xh - 50, y0, zh - 35], max: [xh + 50, y0 + 45, zh + 35] });
      for (const dx of [-30, 30]) b.schroef({ pos: [xh + dx, s * yR, zh], dir: [0, s, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'vulklos–zijbalk (+ lijm)' });
      b.lijmen(1);
      b.bout({ pos: [xh, s * Yo, zh], dir: [0, -s, 0], klem: 135, d: 10, label: 'scharnier rug (slotbout, sluitring tussen vulklos en rugregel)' });
    }

    // ---- steunbeugel ----
    b.begin('Steunbeugel', 'twee armen 45 × 45 en een dwarsregel; draait op slotbouten door de zijbalken');
    let C, rich;
    if (+p.rugstand > 0) {
      const a = aVan(+p.rugstand);
      const c = W(a, -57.5, 0);
      C = [c[0], c[2]];
      rich = [u, nn];
    } else {
      C = Cplat;
      rich = [[1, 0, 0], [0, 0, 1]];
    }
    const e = [C[0] - Q[0], C[1] - Q[1]], le = Math.hypot(...e), eu = [e[0] / le, e[1] / le], ep = [-eu[1], eu[0]];
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yR : -Yi;
      const P = (t2, q) => [Q[0] + eu[0] * t2 + ep[0] * q, y0, Q[1] + eu[1] * t2 + ep[1] * q];
      const kopS = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (i * Math.PI) / 8; return P(-20 + 22.5 * Math.cos(t), 22.5 * Math.sin(t)); });
      b.deel({ naam: 'Steunarm', doorsnede: '45x45', poly: [P(le + 22.5, -22.5), P(le + 22.5, 22.5), ...kopS], n: [0, 1, 0], as: [eu[0], 0, eu[1]], lengte: le + 65, opmerking: 'gat Ø11 voor de slotbout, 45 mm uit het eind' });
      b.bout({ pos: [Q[0], s * Yo, Q[1]], dir: [0, -s, 0], klem: 90, d: 10, label: 'draaipunt steunbeugel (slotbout)' });
      for (const dt of [-10, 10]) b.schroef({ pos: [C[0] + eu[0] * dt, s * Yi, C[1] + eu[1] * dt], dir: [0, -s, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'steunarm–dwarsregel (+ lijm)' });
    }
    {
      const [du, dn] = rich, D = (x, y, z) => [x, y, z];
      const Pd = (a2, y) => D(C[0] + a2 * du[0] - 22.5 * dn[0], y, C[1] + a2 * du[2] - 22.5 * dn[2]);
      b.deel({ naam: 'Dwarsregel steun', doorsnede: '45x45', poly: [Pd(-22.5, -yR), Pd(22.5, -yR), Pd(22.5, yR), Pd(-22.5, yR)], n: dn, as: [0, 1, 0], lengte: 2 * yR });
    }
    b.lijmen(2);
    b.eind();

    // ---- sterkte ----
    b.buiging({ naam: 'Lat (persoon 120 kg, 2 latten dragen)', L: 2 * Yi - 45, t: tl, w: wl, n: 1, P: 600 });
    b.buiging({ naam: 'Zijbalk tussen middenpoot en voeteneinde', L: xV - 70 - xM - 70, t: 145, w: 45, n: 2, P: 1200 });
    b.buiging({ naam: 'Rugregel (leunen)', L: Lr * 0.6, t: 70, w: 45, n: 2, P: 600 });

    // ---- maten ----
    b.maat('voor', [-L / 2, 0, zL], [L / 2, 0, zL], 'h', 'boven', 0);
    b.maat('voor', [L / 2, 0, 0], [L / 2, 0, zL], 'v', 'rechts', 0);
    b.maat('voor', [xK, 0, 0], [xh, 0, 0], 'h', 'onder', 0);
    b.maat('zij', [0, -Yo, zL], [0, Yo, zL], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat (L × B)', `${L} × ${2 * Yo} mm, ligvlak op ${zL} mm`);
    b.infoRegel('Rug', `${Lr} mm, standen plat / ${STANDEN.join('° / ')}° (nu ${+p.rugstand ? p.rugstand + '°' : 'plat'})`);
    b.infoRegel('Kussen', `± ${L - 60} × ${2 * Yi} mm, 2-delig (knik bij het scharnier, ${Math.round(xh - xK)} mm van het hoofdeinde)`);

    b.stap('Zaag alle delen (zaaglijst). Schuin de onderhoeken van de zijbalken af en rond alle randen af (R5).');
    b.stap('Frame: schroef de poten van binnenuit tegen de zijbalken en kopbalken (2 schroeven per vlak, voorboren). Meet de diagonalen.');
    b.stap('Schroef de latregels van binnenuit tegen de zijbalken en de latten van onderaf door de latregels (spleet ± 20 mm).');
    b.stap('Rugdeel: schroef de latten van onderaf door de rugregels en lijm + schroef de nokklossen onder de rugregels (maten van de tekening: per stand één klos).');
    b.stap('Lijm en schroef de vulklossen tegen de zijbalken, boor Ø11 door zijbalk, vulklos en rugregel en zet het rugdeel met slotbouten (sluitring ertussen) vast.');
    b.stap('Steunbeugel: lijm en schroef de dwarsregel tussen de armen, boor Ø11 en bevestig de armen met slotbouten aan de zijbalken. Rug omhoog, dwarsregel achter de gewenste nokklos.');
  },
};

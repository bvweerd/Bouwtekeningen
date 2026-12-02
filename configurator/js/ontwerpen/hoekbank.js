// Hoek-loungebank buiten (loungehörna) in steigerhout-stijl.
// - Twee zitdelen in L-vorm op zitframes (palen 70×70 + regels 45×95); de palen zijn de pootjes.
// - Rugwand: rechte buitenwand (planken op hoeklatten 45×45) met daarvoor een schuin rugpaneel
//   (planken op schuine rugstijlen); afdekplank erover.
// - Armleuningkasten over de volle diepte (tot achter); zitting en rugwand zitten ertussen.
// - Hoek: doorlopend zitvlak, lage kussenopslag of een opslagkubus tot bovenaan de rugleuning.
// - Optioneel kussenopslag onder de zitdelen: vaste achterste plank + scharnierende deksels.
// Alle zichtvlakken worden van binnenuit vastgeschroefd, door hoekbalkjes/palen/regels heen.
// Assen: de hoek van de rugwanden ligt in de oorsprong; kant A loopt naar −x en zit naar voren (−y),
// kant B loopt naar −y en zit naar links (−x). Per kant wordt gebouwd in (u, v): u langs de kant,
// v = diepte vanaf de achterkant; voor B zijn u en v verwisseld.
import { parseMaat } from '../catalogus.js';
import { binnen } from '../kern/geo.js';
import { norm } from '../kern/geo.js';
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { kussenParameter, kussenRij } from '../bouwstenen/kussens.js';
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { isHout } from '../model.js';

const MAT = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (beitsen/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
const getal = (id, label, min, max, std, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard: std, ...extra });

export const hoekloungebank = {
  id: 'hoekloungebank',
  categorie: 'Tuin & terras',
  naam: 'Hoek-loungebank buiten',
  sv: 'Loungehörna / hörnsoffa utomhus',
  buiten: true,
  beschrijving: 'Hoekbank in L-vorm in steigerhout-stijl: armleuningkasten over de volle diepte, schuine rugleuning voor een rechte achterwand, dichte voorkant. In de hoek een zitvlak, een lage kussenopslag of een opslagkubus tot bovenaan de rug; optioneel kussenopslag onder de zitting. Alle planken van binnenuit geschroefd.',
  parameters: [
    kussenParameter(),
    getal('lengteA', 'Lengte lange kant', 1800, 3600, 2700, { hint: 'buitenmaat, inclusief hoek en armleuning' }),
    getal('lengteB', 'Lengte korte kant', 1500, 3200, 2200, { hint: 'buitenmaat, inclusief hoek en armleuning' }),
    getal('diepte', 'Diepte (incl. rugwand)', 750, 1000, 880, { hint: 'zitdiepte = diepte − rugwand' }),
    getal('zithoogte', 'Zithoogte (hout)', 300, 450, 350, { hint: '+ ± 10 cm kussen' }),
    getal('rughoogte', 'Hoogte rugwand', 600, 900, 740),
    { id: 'rughoek', label: 'Schuinte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 12, hint: 't.o.v. verticaal' },
    { id: 'armleuning', label: 'Armleuningkasten aan de uiteinden', groep: 'Afmetingen', type: 'vink', standaard: true },
    getal('armhoogte', 'Hoogte armleuning', 450, 750, 560, { zichtbaar: (p) => p.armleuning }),
    { id: 'hoek', label: 'Hoek', groep: 'Opslag', type: 'keuze', standaard: 'zitting', opties: [{ waarde: 'zitting', label: 'Doorlopend zitvlak' }, { waarde: 'opslag', label: 'Lage kussenopslag (deksel = zitting)' }, { waarde: 'kubus', label: 'Opslagkubus tot bovenaan de rug' }] },
    { id: 'opslagZit', label: 'Kussenopslag onder de zitdelen', groep: 'Opslag', type: 'vink', standaard: false, hint: 'vaste achterste plank, deksels scharnieren' },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MAT).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: '28x145', opties: [{ waarde: '28x145', label: '28 × 145 (terrasplank, geïmpregneerd)' }, { waarde: '22x145', label: '22 × 145 (panel, vuren)' }, { waarde: '45x145', label: '45 × 145 (stevig, steigerhout-look)' }] },
    { id: 'bevMat', label: 'Bevestigingsmiddelen', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2 (aanbevolen)' }, { waarde: 'varmforzinkad', label: 'Thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,

  bouw(p, b) {
    const ok = (m) => !!b.cat.zoekDoorsnede?.(m, b.groepen);
    let plank = p.plank;
    if (!ok(plank)) {
      const alt = ['28x145', '22x145', '45x145'].find(ok);
      if (alt) { b.aangepast(`Planken ${plank.replace('x', '×')} zijn er niet in ${MAT[p.materiaal].label.toLowerCase()}: ${alt.replace('x', '×')} gebruikt.`); plank = alt; }
    }
    const { t: tc, w: wP } = parseMaat(plank);
    const P70 = '70x70', REG = '45x95', HL = '45x45';
    const La = p.lengteA, Lb = p.lengteB, D = p.diepte, Hz = p.zithoogte, Hr = p.rughoogte;
    const arm = p.armleuning, hoek = p.hoek ?? 'zitting', kubus = hoek === 'kubus', hoekOpslag = hoek === 'opslag', zitOpslag = !!p.opslagZit;
    const al = (p.rughoek ?? 12) * Math.PI / 180, tA = Math.tan(al), cA = Math.cos(al), sA = Math.sin(al);
    const zr1 = Hz - tc;                                   // bovenkant zitframe
    // afdekplanken: kies de smalste doorsnede die breed genoeg is
    const kiesKap = (w) => { const m = [plank, '45x170', '45x195', '45x220'].find((x) => ok(x) && parseMaat(x).w >= w - 2) ?? '45x195'; const d = parseMaat(m); const rip = d.w - w > 2 ? w : undefined; return { maat: m, t: d.t, b: rip ?? d.w, rip }; };
    // rugwand: buitenplanken [0, tc], hoeklatten [tc, tc+45], schuine stijlen 70 + rugplanken tc
    const vTop = tc + 45 + (70 + tc) / cA;                 // voorkant rugplank bovenaan
    const kap = kiesKap(vTop + 20), ovC = (kap.b - vTop) / 2, hTop = Hr - kap.t;
    const vF = (z) => vTop + (hTop - z) * tA;              // voorkant rugplanken op hoogte z
    const vS = vF(zr1) - tc / cA;                          // begin zitting (onder de onderste rugplank)
    const v0 = vF(zr1) - (tc + 70) / cA;                   // achterkant zitframe (onder de rugstijlen)
    const v1 = D - tc;                                     // voorkant zitframe (achter de voorbekleding)
    const wA = 2 * tc + 95;                                // armkast: 2 planken + 2 × 45 hoeklat + 5
    const kapA = kiesKap(wA + 10);
    let Ha = arm ? Math.max(p.armhoogte, Hz + 120) : 0;
    if (arm && p.armhoogte < Hz + 120) b.aangepast(`Armleuning verhoogd naar ${Ha} mm (minstens 12 cm boven de zitting).`);
    if (arm && Ha > hTop - 60) { Ha = Math.floor(hTop - 60); b.aangepast(`Armleuning verlaagd naar ${Ha} mm: minstens 6 cm onder de bovenkant van de rugleuning.`); }
    const fout = [];
    if (arm && Ha < Hz + 120) fout.push('Rugwand te laag voor armleuningen: hoger maken of zonder armleuningen.');
    if (v1 - vS < 450) fout.push(`Zitdiepte te klein (${Math.round(v1 - vS)} mm): grotere diepte of minder schuine rug.`);
    if (zr1 - 95 < 150) fout.push('Zithoogte te laag voor het zitframe.');
    if (hTop - Hz < 250) fout.push('Rugwand te laag: minstens 25 cm boven de zitting.');
    const eindZ = (L) => (arm ? L - wA : L - tc);          // einde zitframe / zitting
    const uStart = kubus ? D : D - tc;
    if (eindZ(La) - uStart < 350 || eindZ(Lb) - uStart < 350) fout.push(`Te kort voor deze diepte${arm ? ' en armleuningen' : ''}: minstens ${Math.ceil(uStart + 350 + (arm ? wA : tc))} mm per kant.`);
    if (fout.length) { for (const f of fout) b.melding('fout', f); b.afbreken(); return; }

    // ---- hulpfuncties ----
    const P = (sw, u, v, z) => (sw ? [-v, -u, z] : [-u, -v, z]);
    const doos = (a, c) => ({ min: a.map((x, i) => Math.min(x, c[i])), max: a.map((x, i) => Math.max(x, c[i])) });
    const blok = (sw, naam, maat, a, c, extra = {}) => b.blok({ naam, doorsnede: maat, ...doos(P(sw, ...a), P(sw, ...c)), ...extra });
    const schroef = (sw, pos, dir, o) => b.schroef({ pos: P(sw, ...pos), dir: P(sw, ...dir), ...o });
    const uOf = (sw) => (pt) => (sw ? -pt[1] : -pt[0]);
    const vOf = (sw) => (pt) => (sw ? -pt[0] : -pt[1]);
    const ext = (d, f) => { const xs = [...d.onder, ...d.boven].map(f); return [Math.min(...xs), Math.max(...xs)]; };
    const steun = (pt, behalve) => b.delen.find((d) => isHout(d) && !behalve.includes(d) && binnen(d, pt, -2));
    const runs = (f, s0, s1, behalve) => {
      const uit = []; let cur = null;
      for (let s = s0 + 8; s <= s1 - 8; s += 4) {
        const d = steun(f(s), behalve);
        if (d && cur && cur.d === d) cur.c = s;
        else { if (cur) uit.push(cur); cur = d ? { d, a: s, c: s } : null; }
      }
      if (cur) uit.push(cur);
      return uit.filter((r) => r.c - r.a >= 12);
    };
    const posities = (r) => { const L = r.c - r.a; if (L < 260) return [(r.a + r.c) / 2]; const n = Math.max(2, Math.ceil(L / 500) + 1); return Array.from({ length: n }, (_, i) => r.a + 40 + (i * (L - 80)) / (n - 1)); };
    // plank [r0, r1] (dwars) over [s0, s1] (langs) vastzetten op alles erachter; per onderdeel 2 schroeven
    const vast = (r0, r1, s0, s1, achter, tOf, plaats, alle) => {
      const hw = r1 - r0, mid = (r0 + r1) / 2, per = new Map();
      for (const t of [r0 + 12, mid - hw / 4, mid, mid + hw / 4, r1 - 12]) for (const r of runs((x) => achter(x, t), s0, s1, alle)) {
        const e = per.get(r.d) ?? { a: r.a, c: r.c }; e.a = Math.min(e.a, r.a); e.c = Math.max(e.c, r.c); per.set(r.d, e);
      }
      for (const [d, r] of per) {
        const [t0, t1] = ext(d, tOf);
        const lo = Math.max(r0, t0) + 8, hi = Math.min(r1, t1) - 8;
        if (hi < lo) continue;
        const rijen = hw < 70 ? [(lo + hi) / 2] : hi - lo >= 30 ? [lo + 4, hi - 4] : [(lo + hi) / 2];
        for (const sm of posities(r)) {
          const ss = rijen.length === 1 && hw >= 70 && r.c - r.a >= 40 ? [sm - 12, sm + 12].map((x) => Math.min(Math.max(x, r.a + 8), r.c - 8)) : [sm];
          for (const t of rijen) for (const x of ss) if (binnen(d, achter(x, t), -3)) plaats(x, t, d);
        }
      }
    };
    // liggende planken in het vlak v = vFace (plank aan de dv-kant), van binnenuit geschroefd door wat erachter zit
    const liggend = (sw, naam, u0, u1, vFace, dv, z0, z1, label) => {
      const pl = [];
      for (const q of verdeelPlanken(z0, z1, wP, 3, 60)) pl.push({ d: blok(sw, naam, plank, [u0, dv > 0 ? vFace : vFace - tc, q.a0], [u1, dv > 0 ? vFace + tc : vFace, q.a1], { rip: q.rip, ripSneden: 1 }), q });
      const alle = pl.map((x) => x.d);
      for (const { q } of pl) vast(q.a0, q.a1, u0, u1, (x, z) => P(sw, x, vFace - dv * 6, z), (pt) => pt[2], (x, z, d) => {
        const [a, c] = ext(d, vOf(sw)), ver = dv > 0 ? a : c;
        schroef(sw, [x, ver, z], [0, dv, 0], { door: Math.abs(vFace - ver), ontvang: tc, inslag: tc - 6, type: Math.abs(vFace - ver) + tc - 6 <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: `${label} (van binnenuit)` });
      }, alle);
      return alle;
    };
    // staande planken in het vlak u = uFace (plank aan de du-kant), van binnenuit geschroefd
    const staand = (sw, naam, v0s, v1s, uFace, du, z0, z1, label) => {
      const pl = [];
      for (const q of gelijk(v0s, v1s, 3)) pl.push({ d: blok(sw, naam, plank, [du > 0 ? uFace : uFace - tc, q.a0, z0], [du > 0 ? uFace + tc : uFace, q.a1, z1], { rip: q.rip, ripSneden: 1 }), q });
      const alle = pl.map((x) => x.d);
      for (const { q } of pl) vast(q.a0, q.a1, z0, z1, (z, v) => P(sw, uFace - du * 6, v, z), vOf(sw), (z, v, d) => {
        const [a, c] = ext(d, uOf(sw)), ver = du > 0 ? a : c;
        schroef(sw, [ver, v, z], [du, 0, 0], { door: Math.abs(uFace - ver), ontvang: tc, inslag: tc - 6, type: Math.abs(uFace - ver) + tc - 6 <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: `${label} (van binnenuit)` });
      }, alle);
      return alle;
    };

    // gelijke planken (geen smal reepje aan de rand, zodat elke plank op een balkje valt)
    const gelijk = (a0, a1, gap) => { const n = Math.max(1, Math.ceil((a1 - a0 + gap) / (wP + gap) - 1e-6)), w = (a1 - a0 - (n - 1) * gap) / n; return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (w + gap), a1: a0 + i * (w + gap) + w, rip: w < wP - 0.01 ? w : undefined })); };

    // ---- zitframe ----
    const frame = (sw, naam, u0, u1, { dwars = 'auto', vSteun = null } = {}) => {
      b.begin(naam, 'palen 70×70 (ook de pootjes) met regels 45×95');
      const ud = [];
      for (const uu of [u0, u1 - 70]) for (const vv of [v0, v1 - 70]) blok(sw, 'Poot', P70, [uu, vv, 0], [uu + 70, vv + 70, zr1]);
      for (const vv of [v0, v1 - 45]) {
        blok(sw, 'Langsregel', REG, [u0 + 70, vv, zr1 - 95], [u1 - 70, vv + 45, zr1]);
        for (const [uu, du] of [[u0, 1], [u1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uu, vv + 22.5, z], [du, 0, 0], { door: 70, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
      }
      for (const uu of [u0, u1 - 45]) {
        blok(sw, 'Kopregel', REG, [uu, v0 + 70, zr1 - 95], [uu + 45, v1 - 70, zr1]);
        for (const [vv, dv] of [[v0, 1], [v1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uu + 22.5, vv, z], [0, dv, 0], { door: 70, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'poot–kopregel' });
      }
      if (vSteun !== null) {                               // steunregel onder de vaste achterste zitplank
        blok(sw, 'Steunregel', REG, [u0 + 45, vSteun, zr1 - 95], [u1 - 45, vSteun + 45, zr1]);
        for (const [uu, du] of [[u0, 1], [u1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uu, vSteun + 22.5, z], [du, 0, 0], { door: 45, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'kopregel–steunregel' });
      }
      const ucs = dwars === 'auto' ? (() => { const n = Math.max(0, Math.ceil((u1 - u0 - 45) / 600) - 1); return Array.from({ length: n }, (_, i) => u0 + 22.5 + ((i + 1) * (u1 - u0 - 45)) / (n + 1)); })() : dwars;
      const dv0 = vSteun !== null ? vSteun + 45 : v0 + 45;
      for (const uc of ucs) {
        ud.push(uc);
        blok(sw, 'Dwarsregel', REG, [uc - 22.5, dv0, zr1 - 95], [uc + 22.5, v1 - 45, zr1]);
        for (const [vv, dv, dd] of [[v1, -1, 45], [vSteun !== null ? vSteun : v0, 1, 45]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uc, vv, z], [0, dv, 0], { door: dd, ontvang: 300, inslag: 70, type: 'konstruktionsskruv6', label: 'regel–dwarsregel' });
        if (u1 - u0 > 1300) for (const vv of [v0, v1 - 70]) {
          blok(sw, 'Poot', P70, [uc - 35, vv, 0], [uc + 35, vv + 70, zr1 - 95]);
          const vr = vv === v0 ? v0 + 22.5 : v1 - 22.5;
          for (const du of [-15, 15]) schroef(sw, [uc + du, vr, zr1], [0, 0, -1], { door: 95, ontvang: zr1 - 95, inslag: 60, type: 'konstruktionsskruv6', label: 'langsregel–tussenpoot (onder de zitting)' });
        }
      }
      b.eind();
      return { sw, u0, u1, ud, vSteun };
    };

    // ---- bodem voor een opslagvak: regels langs voor/achter tussen de palen, latten erop ----
    const lat = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseMaat(lat);
    const bodem = (sw, u0, u1, palen) => {
      const vakken = []; let a = u0 + 70;
      for (const uc of [...palen].sort((x, y) => x - y)) { vakken.push([a, uc - 35]); a = uc + 35; }
      vakken.push([a, u1 - 70]);
      for (const [a0, a1] of vakken) {
        if (a1 - a0 < 80) continue;
        for (const vv of [v0, v1 - 45]) {
          blok(sw, 'Bodemregel', HL, [a0, vv, 40], [a1, vv + 45, 85]);
          for (const [uu, du] of [[a0 - 70, 1], [a1 + 70, -1]]) schroef(sw, [uu, vv + 22.5, 62.5], [du, 0, 0], { door: 70, ontvang: 300, inslag: 40, type: 'konstruktionsskruv6', label: 'poot–bodemregel' });
        }
        for (const q of verdeelPlanken(a0, a1, wl, 15)) {
          blok(sw, 'Bodemlat', lat, [q.a0, v0, 85], [q.a1, v1, 85 + tl], { rip: q.rip, ripSneden: 1 });
          const um = (q.a0 + q.a1) / 2, dus = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
          for (const vv of [v0 + 22.5, v1 - 22.5]) for (const du of dus) schroef(sw, [um + du, vv, 85 + tl], [0, 0, -1], { door: tl, ontvang: 45, inslag: 25, type: 'konstruktionsskruv5', label: 'bodemlat–bodemregel' });
        }
      }
    };

    // schroef van onderaf door de ondergrond (regel/klamp) omhoog in een plank met bovenkant zTop
    const zOf = (pt) => pt[2];
    const vanOnder = (sw, u, v, zTop, dikte, d, label) => {
      const [zl] = ext(d, zOf), door = zTop - dikte - zl, ins = Math.max(9, dikte - 6);
      if (door <= 0 || door + ins > 160) return;
      schroef(sw, [u, v, zl], [0, 0, 1], { door, ontvang: dikte, inslag: ins, type: door + ins <= 60 ? 'traskruv' : door + ins <= 120 ? 'konstruktionsskruv5' : 'konstruktionsskruv6', label: `${label} (van onderaf)` });
    };
    const AA = (sw) => assen(b, { u: sw ? [0, -1, 0] : [-1, 0, 0], v: sw ? [-1, 0, 0] : [0, -1, 0] });   // zelfde stelsel als P

    // ---- zitting: vaste planken en/of deksels ----
    const vPl = verdeelPlanken(vS, D, wP, 5, 60);           // zelfde verdeling over de diepte overal
    const vStrip = vPl[0].a1;                               // vaste achterste plank (scharnierlijn)
    const vSteun = vStrip - 45;
    const vasteZit = (sw, u0, u1, planken = vPl) => {
      const alle = planken.map((q) => blok(sw, 'Zitplank', plank, [u0, q.a0, zr1], [u1, q.a1, Hz], { rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' }));
      planken.forEach((q, i) => vast(q.a0, q.a1, u0, u1, (x, v) => P(sw, x, v, zr1 - 6), vOf(sw), (x, v, d) => vanOnder(sw, x, v, Hz, tc, d, 'zitplank–frame'), alle.filter((_, j) => j !== i).concat([alle[i]])));
      return alle;
    };
    let nDeksels = 0;
    const deksels = (sw, u0, u1, vB, kMin = -Infinity, kMax = Infinity) => {                   // deksels tussen u0 en u1, achterrand vB (na de vaste plank)
      const n = Math.max(1, Math.ceil((u1 - u0) / 1000)), w = (u1 - u0 - (n - 1) * 5) / n, lids = [];
      for (let i = 0; i < n; i++) {
        const a = u0 + i * (w + 5), c = a + w;
        b.begin('Deksel kussenopslag', 'zitplanken op klampen; scharnieren aan de vaste achterste plank');
        const kl = [Math.max(a + 60, kMin), Math.min(c - 60, kMax) - 45]; if (c - a > 800) kl.splice(1, 0, (a + c) / 2 - 22.5);
        for (const uk of kl) blok(sw, 'Dekselklamp', '45x70', [uk, vB + 5, zr1 - 70], [uk + 45, v1 - 50, zr1]);
        for (const q of vPl.slice(1)) {
          blok(sw, 'Dekselplank', plank, [a, q.a0, zr1], [c, q.a1, Hz], { rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' });
          const lo = Math.max(q.a0, vB + 5) + 12, hi = Math.min(q.a1, v1 - 50) - 12;
          if (hi >= lo) for (const uk of kl) for (const v of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) schroef(sw, [uk + 22.5, v, zr1 - 70], [0, 0, 1], { door: 70, ontvang: tc, inslag: Math.max(9, tc - 6), type: 'konstruktionsskruv5', label: 'klamp–dekselplank (van onderaf)' });
        }
        b.gat({ pos: P(sw, (a + c) / 2, D - 40, Hz), dir: [0, 0, -1], d: 30, L: tc, label: 'greepgat Ø30' });
        // twee scharnieren bovenop over de naad met de vaste achterste plank
        const vdir = P(sw, 0, 1, 0).map((x, i) => x - P(sw, 0, 0, 0)[i]);
        for (const u of [a + 100, c - 100]) b.beslag({ id: 'gangjarn75', pos: P(sw, u, vB + 2.5, Hz), n: [0, 0, 1], as: vdir, draaias: P(sw, 1, 0, 0), maat: [75, 35, 2], label: 'scharnier 75', toelichting: 'deksels kussenopslag aan de vaste achterste zitplank' });
        b.eind();
        lids.push([a, c]); nDeksels++;
      }
      return lids;
    };
    // steunlatten waarop de dekselklampen rusten: op de voorste langsregel en de steunregel
    const steunlatten = (sw, a0, a1, vB) => {
      if (a1 - a0 < 60) return;
      for (const [vv, dv] of [[v1 - 90, 1], [vB, -1]]) {
        blok(sw, 'Steunlat', HL, [a0, vv, zr1 - 115], [a1, vv + 45, zr1 - 70]);
        const n = Math.max(2, Math.ceil((a1 - a0) / 400) + 1);
        for (let i = 0; i < n; i++) schroef(sw, [a0 + 20 + (i * (a1 - a0 - 40)) / (n - 1), dv > 0 ? vv : vv + 45, zr1 - 92.5], [0, dv, 0], { door: 45, ontvang: 45, inslag: 30, type: 'konstruktionsskruv5', label: 'steunlat–regel' });
      }
    };

    // ---- rugwand: rechte buitenwand + schuin rugpaneel + kopschot + afdekplank ----
    const rugwand = (sw, { uBuiten0, uLat0, uStijl0, uRug0, uEind, uKap0, uKap1 }) => {
      b.begin(`Rugwand ${sw ? 'B' : 'A'}`, `buitenwand op hoeklatten, rugpaneel op schuine stijlen (${p.rughoek ?? 12}°), afdekplank`);
      const uLaatst = uEind - tc - 45;
      const n = Math.max(2, Math.ceil((uLaatst - uStijl0) / 600) + 1);
      const us = Array.from({ length: n }, (_, i) => uStijl0 + (i * (uLaatst - uStijl0)) / (n - 1));
      const lat = uLat0 < uStijl0 - 45 ? [uLat0, ...us] : us;
      for (const u of lat) blok(sw, 'Hoeklat rugwand', HL, [u, tc, 0], [u + 45, tc + 45, hTop]);
      liggend(sw, 'Rugbekleding achter', uBuiten0, uEind, tc, -1, 50, hTop, 'achterplank–hoeklat');
      // schuine stijlen
      const zb = zr1, vFb = vF(zb) - tc / cA;
      for (const u of us) {
        const poly = [[u, vFb - 70 / cA, zb], [u, vFb, zb], [u, vF(hTop) - tc / cA, hTop], [u, tc + 45, hTop]];
        b.deel({ naam: 'Rugstijl (schuin)', doorsnede: '45x70', poly: poly.map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: norm(P(sw, 0, -sA, cA)), lengte: (hTop - zb) / cA + 70 * tA, hoekA: p.rughoek ?? 12, hoekB: p.rughoek ?? 12, opmerking: 'beide uiteinden horizontaal afgezaagd' });
        if (steun(P(sw, u + 22.5, v0 + 22.5, zb - 10), [])) for (const dv of [-10, 10]) schroef(sw, [u + 22.5, v0 + 22.5 + dv, zb - 95], [0, 0, 1], { door: 95, ontvang: 100, inslag: 45, type: 'konstruktionsskruv6', label: 'zitframe–rugstijl (van onderaf)' });
        if (lat.includes(u)) {
          // vulklos (wig) tussen hoeklat en schuine stijl; schuin door stijl en klos in de hoeklat
          const h = 150;
          b.deel({ naam: 'Vulklos', doorsnede: '45x45', poly: [[u, tc + 45, hTop], [u, tc + 45, hTop - h], [u, tc + 45 + h * tA, hTop - h]].map((q) => P(sw, ...q)), n: P(sw, 1, 0, 0), as: [0, 0, 1], lengte: h, opmerking: `wig ${p.rughoek ?? 12}°, lijmen` });
          schroef(sw, [u + 22.5, tc + 45 + 30, hTop], norm([0, -0.45, -0.89]), { door: 67, ontvang: 45, inslag: 33, type: 'konstruktionsskruv5', label: 'rugstijl–vulklos–hoeklat (schuin, + lijm, onder de afdekplank)' });
          b.lijmen(1);
        }
      }
      // rugplanken in het schuine vlak; onderkant net boven de zitting
      const s0 = tc * tA, s1 = (hTop - Hz) / cA;
      const F = (s) => [vF(Hz) - s * sA, Hz + s * cA];
      const nB = [0, -cA, -sA];                             // van de voorkant de plank in (naar achter-onder)
      for (const q of verdeelPlanken(s0, s1, wP, 3, 60)) {
        const [va, za] = F(q.a0), [vc, zc] = F(q.a1);
        const ua = typeof uRug0 === 'function' ? uRug0(za) : uRug0, uc = typeof uRug0 === 'function' ? uRug0(zc) : uRug0;
        const poly = [[ua, va, za], [uEind - tc, va, za], [uEind - tc, vc, zc], [uc, vc, zc]];
        b.deel({ naam: 'Rugplank', doorsnede: plank, poly: poly.map((x) => P(sw, ...x)), n: P(sw, ...nB), as: P(sw, 1, 0, 0), lengte: uEind - tc - Math.min(ua, uc), rip: q.rip, ripSneden: q.rip ? 1 : 0, opmerking: 'randen afronden' });
        const sm = (q.a0 + q.a1) / 2, ds = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
        for (const u of us) for (const d of ds) {
          const [vm, zm] = F(sm + d);
          schroef(sw, [u + 22.5, vm + nB[1] * (tc + 70), zm + nB[2] * (tc + 70)], [0, cA, sA], { door: 70, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: 'rugplank–stijl (van achteren, vóór montage)' });
        }
      }
      // kopschot: sluit de rugwand af boven de zitting (staande planken, voorkant volgt de schuinte)
      const zK0 = Hz, topV = (v) => Math.max(zK0, Math.min(hTop, hTop + (vTop - v) / tA));
      const uK = uEind - tc;
      for (const q of gelijk(tc, vF(zK0), 3)) {
        const pts = [[q.a0, zK0], [q.a1, zK0]];
        if (q.a1 > vTop && q.a0 < vTop) pts.push([q.a1, topV(q.a1)], [vTop, hTop]); else pts.push([q.a1, topV(q.a1)]);
        pts.push([q.a0, topV(q.a0)]);
        for (let i = pts.length - 1; i > 0; i--) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 0.5) pts.splice(i, 1);   // ontaarde hoekpunten weg
        const kp = b.deel({ naam: 'Kopschot rugwand', doorsnede: plank, poly: pts.map(([v, z]) => P(sw, uK, v, z)), n: P(sw, 1, 0, 0), as: [0, 0, 1], lengte: hTop - zK0, rip: q.a1 - q.a0 < wP - 0.01 ? q.a1 - q.a0 : undefined, ripSneden: 1, opmerking: 'bovenkant schuin volgens de rugleuning' });
        const gevonden = new Map();
        for (let vv = q.a0 + 10; vv <= q.a1 - 10; vv += 5) for (const zz of [zK0 + 40, zK0 + 120, Math.min(topV(vv), hTop) - 100, Math.min(topV(vv), hTop) - 35]) {
          if (zz < zK0 + 20) continue;
          const d = steun(P(sw, uK - 6, vv, zz), [kp]); if (!d || !/^(Hoeklat|Rugstijl|Vulklos)/.test(d.naam)) continue;
          if (!binnen(d, P(sw, uK - 20, vv, zz), -8)) continue;
          const l = gevonden.get(d) ?? []; l.push([vv, zz]); gevonden.set(d, l);
        }
        for (const [d, alle] of gevonden) {
          // de twee punten die het verst uit elkaar liggen
          let best = [alle[0]], afst = 0;
          for (const a of alle) for (const c of alle) { const h = Math.hypot(a[0] - c[0], a[1] - c[1]); if (h > afst) { afst = h; best = [a, c]; } }
          for (const [vv, zz] of (afst >= 20 ? best : [alle[0]])) { const [a] = ext(d, uOf(sw)); schroef(sw, [a, vv, zz], [1, 0, 0], { door: uK - a, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: 'kopschot–hoeklat/stijl (van binnenuit)' }); } }
      }
      // afdekplank
      b.blok({ naam: 'Afdekplank', doorsnede: kap.maat, rip: kap.rip, ripSneden: kap.rip ? 1 : 0, ...doos(P(sw, uKap0, -ovC, hTop), P(sw, uKap1, vTop + ovC, Hr)), opmerking: 'randen afronden, kopse kant schuin' });
      // afdekplank van onderaf: een hoekklos naast elke hoeklat, in de hoeklat en omhoog in de afdekplank
      for (const u of lat) {
        const naar = u + 90 <= uEind - tc - 2 && !lat.some((x) => x > u && x < u + 95) ? 1 : -1;
        const ku = naar > 0 ? u + 45 : u - 45;
        if (ku < uKap0 + 5 || ku + 45 > uKap1 - 5) continue;
        hoekklos(AA(sw), { van: [ku, tc, hTop - 70], tot: [ku + 45, tc + 45, hTop], maat: '45x45', doelen: [{ dir: [-naar, 0, 0], dikte: 45, label: 'klos–hoeklat' }, { dir: [0, 0, 1], dikte: kap.t, label: 'klos–afdekplank' }] });
      }
      b.eind();
      return { us, lat };
    };

    // ---- armleuningkast over de volle diepte ----
    const armkast = (sw, L) => {
      const u0 = L - wA, hA = Ha - kapA.t, ui = u0 + tc, uo = L - tc - 45;
      b.begin(`Armleuning ${sw ? 'B' : 'A'}`, 'kast met hoekbalkjes 45×45 en regels; planken van binnenuit geschroefd');
      for (const uu of [ui, uo]) for (const vv of [tc, D - tc - 45]) blok(sw, 'Hoekbalkje', HL, [uu, vv, 0], [uu + 45, vv + 45, hA]);
      for (const uu of [ui, uo]) for (const z0 of [120, hA - 45]) {
        blok(sw, 'Armregel', HL, [uu, tc + 45, z0], [uu + 45, D - tc - 45, z0 + 45]);
        for (const [vv, dv] of [[tc, 1], [D - tc, -1]]) schroef(sw, [uu + 22.5, vv, z0 + 22.5], [0, dv, 0], { door: 45, ontvang: 300, inslag: 45, type: 'konstruktionsskruv5', label: 'hoekbalkje–armregel' });
      }
      staand(sw, 'Armbekleding buiten', 0, D, L - tc, 1, 50, hA, 'armplank buiten–hoekbalkje/regel');
      const binnenPl = staand(sw, 'Armbekleding binnen', tc, D - tc, u0 + tc, -1, 50, hA, 'armplank binnen–hoekbalkje/regel');
      for (const [vv, dv, naam] of [[D - tc, 1, 'Armbekleding voor'], [tc, -1, 'Armbekleding achter']]) {
        const pl = blok(sw, naam, plank, [u0, dv > 0 ? vv : vv - tc, 50], [L - tc, dv > 0 ? vv + tc : vv, hA], { rip: wA - tc < wP - 0.01 ? wA - tc : undefined, ripSneden: 1 });
        for (const uu of [ui, uo]) for (const z of [140, hA - 100]) { const ver = dv > 0 ? vv - 45 : vv + 45; void pl; schroef(sw, [uu + 22.5, ver, z], [0, dv, 0], { door: 45, ontvang: tc, inslag: tc - 6, type: 'traskruv', label: `${naam.toLowerCase()}–hoekbalkje (van binnenuit)` }); }
      }
      b.blok({ naam: 'Armleuning', doorsnede: kapA.maat, rip: kapA.rip, ripSneden: kapA.rip ? 1 : 0, afschuin: { richting: P(sw, 0, 1, 0), maat: 15 }, ...doos(P(sw, u0, -10, hA), P(sw, L + 10, D + 15, Ha)), opmerking: 'bovenkant afronden; voorkant 15 mm afgeschuind' });
      for (const uu of [ui, uo]) for (const f of [0.15, 0.5, 0.85]) schroef(sw, [uu + 22.5, tc + 45 + f * (D - 2 * tc - 90), hA - 45], [0, 0, 1], { door: 45, ontvang: kapA.t, inslag: Math.max(9, kapA.t - 6), type: 'konstruktionsskruv5', label: 'armregel–armleuning (van onderaf)' });
      b.eind();
      // zitframe aan de armkast: door de eindpaal en de binnenplank in hoekbalkje / armregel
      // v midden op een binnenplank (niet in een spleet)
      const opPlank = (v) => { const pl = binnenPl.map((d) => ext(d, vOf(sw))).find(([a, c]) => v >= a + 8 && v <= c - 8); return pl ? v : (() => { const q = binnenPl.map((d) => ext(d, vOf(sw))).sort((x, y) => Math.abs((x[0] + x[1]) / 2 - v) - Math.abs((y[0] + y[1]) / 2 - v))[0]; return Math.min(Math.max(v, q[0] + 10), q[1] - 10); })(); };
      for (const [v, z] of [[opPlank(D - tc - 22.5), 200], [opPlank(v0 + 35), 142.5]]) if (steun(P(sw, ui + 20, v, z), []) && steun(P(sw, u0 - 35, v, z), [])) schroef(sw, [u0 - 70, v, z], [1, 0, 0], { door: 70 + tc, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'zitframe–armkast' });
    };

    // ================= opbouw =================
    const zijden = [{ sw: false, L: La }, { sw: true, L: Lb }];
    const opslagPalen = [];
    // ---- hoek ----
    if (kubus) {
      const hK = Hr - tc;
      b.begin('Opslagkubus', 'kubus tot bovenaan de rug met hoekbalkjes 45×45; planken van binnenuit, deksel bovenop');
      for (const x of [tc, D - tc - 45]) for (const y of [tc, D - tc - 45]) blok(false, 'Hoekbalkje kubus', HL, [x, y, 0], [x + 45, y + 45, hK]);
      for (const y of [tc, D - tc - 45]) for (const z0 of [40, hK - 45]) {
        blok(false, 'Kubusregel', HL, [tc + 45, y, z0], [D - tc - 45, y + 45, z0 + 45]);
        for (const [x, d] of [[tc, 1], [D - tc, -1]]) schroef(false, [x, y + 22.5, z0 + 22.5], [d, 0, 0], { door: 45, ontvang: 300, inslag: 40, type: 'konstruktionsskruv5', label: 'hoekbalkje–kubusregel' });
      }
      liggend(false, 'Kubuswand', 0, D, tc, -1, 50, hK, 'kubusplank–hoekbalkje');
      liggend(true, 'Kubuswand', tc, D, tc, -1, 50, hK, 'kubusplank–hoekbalkje');
      liggend(true, 'Kubuswand', tc, D, D - tc, 1, 50, hK, 'kubusplank–hoekbalkje');
      liggend(false, 'Kubuswand', tc, D - tc, D - tc, 1, 50, hK, 'kubusplank–hoekbalkje');
      for (const q of verdeelPlanken(tc + 45, D - tc - 45, wl, 15)) {
        blok(false, 'Bodemlat', lat, [q.a0, tc, 85], [q.a1, D - tc, 85 + tl], { rip: q.rip, ripSneden: 1 });
        for (const y of [tc + 22.5, D - tc - 22.5]) schroef(false, [(q.a0 + q.a1) / 2, y, 85 + tl], [0, 0, -1], { door: tl, ontvang: 45, inslag: 25, type: 'konstruktionsskruv5', label: 'bodemlat–kubusregel' });
      }
      b.eind();
      b.begin('Deksel kubus', 'planken op twee klampen; scharnieren achter op de buitenwand');
      const kl = [tc + 60, D - tc - 60 - 45];
      for (const x of kl) blok(false, 'Dekselklamp', '45x70', [x, tc + 50, hK - 70], [x + 45, D - tc - 50, hK]);
      const nL = Math.ceil((D + 2 * ovC + 5) / (wP + 5) - 1e-6), wL = (D + 2 * ovC - (nL - 1) * 5) / nL;   // gelijke planken: ook de buitenste liggen op de klampen
      const lidPl = Array.from({ length: nL }, (_, i) => ({ a0: -ovC + i * (wL + 5), a1: -ovC + i * (wL + 5) + wL, rip: wL < wP - 0.01 ? wL : undefined }));
      for (const q of lidPl) {
        blok(false, 'Dekselplank', plank, [-ovC, q.a0, hK], [D + ovC, q.a1, Hr], { rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' });
        const lo = Math.max(q.a0, tc + 50) + 12, hi = Math.min(q.a1, D - tc - 50) - 12;
        if (hi >= lo) for (const x of kl) for (const y of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) schroef(false, [x + 22.5, y, hK - 70], [0, 0, 1], { door: 70, ontvang: tc, inslag: Math.max(9, tc - 6), type: 'konstruktionsskruv5', label: 'klamp–dekselplank (van onderaf)' });
      }
      b.eind();
      for (const du of [-35, 35]) b.gat({ pos: P(false, D / 2 + du, D + ovC - 45, Hr), dir: [0, 0, -1], d: 30, L: Hr - hK, label: 'greepgat (2× Ø30, ertussen uitzagen)' });
      for (const u of [D / 4, (3 * D) / 4]) b.beslag({ id: 'gangjarn75', pos: P(false, u, -ovC + 40, Hr), n: [0, 0, 1], as: P(false, 0, 1, 0).map((x, i) => x - P(false, 0, 0, 0)[i]), draaias: P(false, 1, 0, 0), maat: [75, 35, 2], label: 'scharnier 75', toelichting: 'deksel kubus, achter' });
      b.infoRegel('Opslagkubus', `${Math.round(D - 2 * tc)} × ${Math.round(D - 2 * tc)} × ${Math.round(hK - 85 - tl)} mm binnen`);
    } else {
      const C = frame(false, hoekOpslag ? 'Hoekframe (opslag)' : 'Hoekframe', v0, v1, { dwars: hoekOpslag ? [] : 'auto', vSteun: hoekOpslag ? vSteun : null });
      void C;
      if (hoekOpslag) {
        // steunregel aan de B-kant (onder de vaste plank van B in de hoek)
        blok(false, 'Steunregel', REG, [vSteun, vStrip, zr1 - 95], [vStrip, v1 - 45, zr1]);
        for (const [y, d] of [[v1, -1], [vSteun, 1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(false, [vSteun + 22.5, y, z], [0, d, 0], { door: 45, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'regel–steunregel' });
        steunlatten(false, vStrip, v1 - 70, vStrip);
        bodem(false, v0, v1, []);
        if (!zitOpslag) {                                  // tussenwanden naar de zitframes
          liggend(false, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
          liggend(true, 'Tussenwand opslag', v0, v1, v1, 1, 50, zr1, 'tussenwand–hoekframe');
        }
      }
    }
    // ---- zitframes, rugwanden, voorkant, zitting, armen ----
    const fStart = kubus || (hoekOpslag && !zitOpslag) ? D : D - tc;
    for (const { sw, L } of zijden) {
      const u1 = eindZ(L);
      let ucs = 'auto', lids = null;
      if (zitOpslag) {
        const a = D, n = Math.max(1, Math.ceil((u1 - a) / 1000)), w = (u1 - a - (n - 1) * 5) / n;
        ucs = Array.from({ length: n - 1 }, (_, i) => a + (i + 1) * (w + 5) - 2.5);
        lids = [a, u1];
      }
      const fr = frame(sw, `Zitframe ${sw ? 'B' : 'A'}`, fStart, u1, { dwars: ucs, vSteun: zitOpslag ? vSteun : null });
      if (fr.u1 - fr.u0 > 1300) opslagPalen.push(...fr.ud);
      // zitframe aan hoek (hoekframe of kubus): door de eerste palen
      for (const v of [v1 - 35, v0 + 35]) for (const z of [140, zr1 - 140]) if (steun(P(sw, fStart - (fStart === D ? tc : 0) - 20, v, z), [])) schroef(sw, [fStart + 70, v, z], [-1, 0, 0], { door: 70 + (fStart === D ? tc : 0), ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'zitframe–hoek' });
      // rugwand
      const uEind = arm ? L - wA : L;
      rugwand(sw, {
        uBuiten0: kubus ? D : sw ? tc : 0,
        uLat0: kubus ? D : sw ? tc + 45 : tc,
        uStijl0: kubus ? D : vF(zr1) + 10,
        uRug0: kubus ? D : sw ? (z) => vF(z) + 3 + tc * sA * tA : tc + 45,   // speling zodat de schuine planken in de hoek niet overlappen
        uEind,
        uKap0: kubus ? D + ovC : sw ? vTop + ovC : -ovC,
        uKap1: arm ? uEind + 10 : L + ovC,
      });
      // voorkant
      b.begin(`Voorkant ${sw ? 'B' : 'A'}`, 'liggende planken, van binnenuit door de palen geschroefd');
      liggend(sw, 'Voorbekleding', kubus ? D : sw ? D : D - tc, u1 + (arm ? 0 : tc), v1, 1, 50, zr1, 'voorplank–paal');
      b.eind();
      // zitting
      const uZ0 = kubus ? D : sw ? (hoekOpslag ? vStrip + 3 : D) : vS;
      if (!zitOpslag && !hoekOpslag) vasteZit(sw, uZ0, u1);
      else {
        // vaste achterste plank over de hele lengte, rest vast of deksels
        vasteZit(sw, uZ0, u1, [vPl[0]]);
        const delen = [];
        if (!sw && hoekOpslag) delen.push({ a: vStrip + 3, c: D - 2.5, deksel: true, hoekvak: true });
        else if (!sw && !kubus) delen.push({ a: vS, c: D, deksel: false });
        if (zitOpslag) delen.push({ a: lids[0] + (delen.length ? 2.5 : 0), c: lids[1], deksel: true });
        else delen.push({ a: D, c: u1, deksel: false });
        for (const dl of delen) {
          if (!dl.deksel) { vasteZit(sw, dl.a, dl.c, vPl.slice(1)); continue; }
          if (dl.hoekvak) { deksels(false, dl.a, dl.c, vStrip, vStrip + 5, v1 - 75); continue; }
          const ls = deksels(sw, dl.a, dl.c, vStrip, fr.u0 + 75, fr.u1 - 75);
          let a0 = fr.u0 + 70; void ls;
          for (const uc of fr.ud) { steunlatten(sw, a0, uc - 35, vStrip); a0 = uc + 35; }
          steunlatten(sw, a0, fr.u1 - 70, vStrip);
          bodem(sw, fr.u0, fr.u1, fr.ud.filter(() => fr.u1 - fr.u0 > 1300));
        }
      }
      if (arm) armkast(sw, L);
    }
    if (!arm) for (const { sw, L } of zijden) {
      const pl = [];
      for (const q of verdeelPlanken(50, Hz, wP, 3, 60)) pl.push({ d: blok(sw, 'Kopse bekleding', plank, [L - tc, tc, q.a0], [L, v1, q.a1], { rip: q.rip, ripSneden: 1 }), q });
      const alle = pl.map((x) => x.d);
      for (const { q } of pl) vast(q.a0, q.a1, tc, v1, (v, z) => P(sw, L - tc - 6, v, z), (pt) => pt[2], (v, z, d) => {
        const [a] = ext(d, uOf(sw)); schroef(sw, [a, v, z], [1, 0, 0], { door: L - tc - a, ontvang: tc, inslag: tc - 6, type: L - tc - a + tc - 6 <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: 'kopse plank–paal/hoeklat (van binnenuit)' });
      }, alle);
    }

    // ---- sterkte ----
    const span = Math.min(600, Math.max(...zijden.map(({ L }) => (eindZ(L) - fStart - 45) / Math.max(1, Math.ceil((eindZ(L) - fStart - 45) / 600)))));
    b.buiging({ naam: 'Zitplank (persoon 100 kg op 2 planken)', L: span, t: tc, w: wP, n: 2, P: 1000 });
    if (zitOpslag || hoekOpslag) {
      b.buiging({ naam: 'Dekselplank tussen de klampen (persoon 100 kg)', L: 1000 / 2 - 60, t: tc, w: wP, n: 2, P: 1000 });
      b.buiging({ naam: 'Dekselklamp (persoon 100 kg)', L: v1 - 50 - vStrip - 5, t: 70, w: 45, n: 1, P: 1000 });
    }

    // ---- maten, info, stappen ----
    b.maat('voor', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'onder', 0);
    b.maat('voor', P(false, 0, 0, 0), P(false, 0, 0, Hr), 'v', 'links', 0);
    b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Hz), 'v', 'rechts', 0);
    if (arm) b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Ha), 'v', 'rechts', 1);
    b.maat('zij', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'h', 'onder', 0);
    b.maat('boven', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'boven', 0);
    b.maat('boven', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'v', 'links', 0);
    b.maat('boven', P(false, La, 0, 0), P(false, La, D, 0), 'v', 'rechts', 0);
    const zd = Math.round(D - vS);
    b.infoRegel('Buitenmaat', `${La} × ${Lb} mm, diepte ${D}, rug ${Hr} mm`);
    b.infoRegel('Zitting', `${Hz} mm hout (+ kussen ± 100 mm), zitdiepte ${zd} mm, rugleuning ${p.rughoek ?? 12}° schuin`);
    if (p.kussens && p.kussens !== 'geen') for (const [sw, ua, ub] of [[false, kubus ? D : vS, eindZ(La)], [true, D, eindZ(Lb)]]) {
      kussenRij(b, { merk: p.kussens, lengte: ub - ua, diepte: D - vF(Hz + 100) - 5, as: P(sw, 1, 0, 0), label: sw ? 'korte kant' : 'lange kant',
        zit: (u, v) => P(sw, ua + u, D - v, Hz), nRug: P(sw, 0, cA, sA),
        rug: (u, s2) => { const z = Hz + s2 * cA; return P(sw, ua + u, vF(z), z); } });
    }
    b.infoRegel('Kussens', `zit lange kant ${Math.round(eindZ(La) - (kubus ? D : vS))} × ${zd}, korte kant ${Math.round(eindZ(Lb) - D)} × ${zd} mm; rugkussens ± ${Math.round((hTop - Hz) / cA)} mm hoog`);
    if (nDeksels) b.infoRegel('Kussenopslag', `${nDeksels} deksel(s) met greepgat; bodem van latten met spleten (water loopt weg)`);
    b.melding('info', 'Zet de bank op tegels of rubberen doppen. Alle planken worden van binnenuit door hoekbalkjes, palen en regels geschroefd: aan de buitenkant geen schroefkoppen. Kussens bij regen binnen of in de opslag.');
    b.stap('Zaag palen, regels, hoekbalkjes, schuine rugstijlen (beide uiteinden horizontaal) en planken; rond zichtbare randen af en schuur.');
    b.stap('Maak de zitframes: palen op de hoeken met langs- en kopregels (2 constructieschroeven per eind), dwarsregels om de max. 60 cm' + (zitOpslag || hoekOpslag ? '; bij de opslag een steunregel onder de vaste achterste plank en steunlatten voor de deksels.' : '.'));
    if (kubus) b.stap('Bouw de opslagkubus: vier hoekbalkjes met regels, wanden van binnenuit door de balkjes schroeven, latten als bodem, deksel met twee klampen en scharnieren achter.');
    b.stap('Zet de frames in een L, waterpas, en schroef ze aan elkaar en aan de hoek.');
    b.stap('Rugwand: schroef de achterplanken van binnenuit op de hoeklatten. Maak het rugpaneel plat op de werkbank: rugplanken van achteren op de schuine stijlen. Zet het paneel op het zitframe (van onderaf schroeven) en schuin in de hoeklatten; kopschot erop, afdekplank van onderaf via klosjes.');
    if (arm) b.stap('Armleuningkasten (volle diepte): hoekbalkjes met regels, planken van binnenuit; kast tegen zitframe en rugwand schroeven, afdekplank erop.');
    b.stap('Voorbekleding van binnenuit door de palen schroeven (onderste plank 5 cm vrij van de grond).');
    b.stap('Zitplanken van onderaf door de regels schroeven' + (nDeksels ? '; deksels: planken op klampen, met twee scharnieren aan de vaste achterste plank.' : '.'));
  },
};

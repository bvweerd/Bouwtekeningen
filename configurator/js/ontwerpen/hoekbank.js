// Hoek-loungebank buiten (loungehörna): twee zitdelen in L-vorm op frames van palen en regels,
// dichte voorkant van liggende planken, rugwand met planken aan beide kanten en afdekplank,
// armleuningkasten aan de uiteinden. In de hoek een doorlopend zitvlak of een kussenopslag
// met scharnierend deksel.
// Assen: de hoek van de rugwanden ligt in de oorsprong; de lange kant (A) loopt naar −x en zit naar
// voren (−y), de korte kant (B) loopt naar −y en zit naar links (−x) – zo tonen voor- en zijaanzicht de zitkant.
// Elke kant wordt gebouwd in eigen coördinaten (u langs de kant, v = diepte vanaf de rug);
// voor kant B worden u en v verwisseld.
import { parseMaat } from '../catalogus.js';
import { binnen } from '../controle.js';
import { verdeelPlanken } from './verdeel.js';

const MAT = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (beitsen/oliën)', groepen: ['konstruktionsvirke', 'panel'] },
};
const getal = (id, label, min, max, std, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard: std, ...extra });

export const hoekloungebank = {
  id: 'hoekloungebank',
  naam: 'Hoek-loungebank buiten',
  sv: 'Loungehörna / hörnsoffa utomhus',
  buiten: true,
  beschrijving: 'Hoekbank in L-vorm in de stijl van een steigerhouten loungebank: dichte voorkant van liggende planken, rugwand met afdekplank, armleuningkasten aan de uiteinden. In de hoek een doorlopend zitvlak of een kussenopslag met scharnierend deksel. Zitting ± 35 cm hoog voor loungekussens.',
  parameters: [
    getal('lengteA', 'Lengte lange kant', 1800, 3600, 2600, { hint: 'buitenmaat, inclusief hoek' }),
    getal('lengteB', 'Lengte korte kant', 1500, 3200, 2100, { hint: 'buitenmaat, inclusief hoek' }),
    getal('diepte', 'Diepte (incl. rugwand)', 700, 950, 820, { hint: 'zitdiepte = diepte − rugwand' }),
    getal('zithoogte', 'Zithoogte (hout)', 300, 450, 350, { hint: '+ ± 10 cm kussen' }),
    getal('rughoogte', 'Hoogte rugwand', 600, 900, 720),
    { id: 'armleuning', label: 'Armleuningkasten aan de uiteinden', groep: 'Afmetingen', type: 'vink', standaard: true },
    getal('armhoogte', 'Hoogte armleuning', 450, 750, 560, { zichtbaar: (p) => p.armleuning }),
    { id: 'hoek', label: 'Hoek', groep: 'Afmetingen', type: 'keuze', standaard: 'zitting', opties: [{ waarde: 'zitting', label: 'Doorlopend zitvlak (zoals op de foto)' }, { waarde: 'opslag', label: 'Kussenopslag met scharnierend deksel' }] },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MAT).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'plank', label: 'Planken', groep: 'Materiaal', type: 'keuze', standaard: '28x145', opties: [{ waarde: '28x145', label: '28 × 145 (terrasplank, geïmpregneerd)' }, { waarde: '22x145', label: '22 × 145 (panel, vuren)' }, { waarde: '45x145', label: '45 × 145 (stevig, steigerhout-look)' }] },
    { id: 'bevMat', label: 'Bevestigingsmiddelen', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2 (aanbevolen)' }, { waarde: 'varmforzinkad', label: 'Thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,

  bouw(p, b) {
    const ok = (m) => !!b.cat.zoekDoorsnede?.(m, b.groepen);
    // planken: past de keuze niet bij de houtsoort, dan automatisch de dichtstbijzijnde
    let plank = p.plank;
    if (!ok(plank)) {
      const alt = ['28x145', '22x145', '45x145'].find(ok);
      if (alt) { b.aangepast(`Planken ${plank.replace('x', '×')} zijn er niet in ${MAT[p.materiaal].label.toLowerCase()}: ${alt.replace('x', '×')} gebruikt.`); plank = alt; }
    }
    const { t: tc, w: wP } = parseMaat(plank);
    const P70 = '70x70', REG = '45x95', ST = '45x70';
    const La = p.lengteA, Lb = p.lengteB, D = p.diepte, Hz = p.zithoogte, Hr = p.rughoogte;
    const arm = p.armleuning, opslag = p.hoek === 'opslag';
    const rbS = tc + 70, rb = rbS + tc;                 // voorkant staanders, binnenkant rugwand
    const wA = tc + 70 + tc;                            // breedte armleuningkast
    const zr1 = Hz - tc;                                // bovenkant frame (onderkant zitplanken)
    // afdekplank rugwand / armleuning: ± 10 mm overstek opzij
    const capW = rb + 20;
    const capMaat = [plank, '45x170', '45x195'].find((m) => ok(m) && parseMaat(m).w >= capW - 2) ?? plank;
    const { t: capT, w: capWm } = parseMaat(capMaat);
    const capB = Math.min(capWm, capW), capRip = capWm - capB > 2 ? capB : undefined, ovC = (capB - rb) / 2;
    let Ha = arm ? Math.max(p.armhoogte, Hz + 120) : 0;
    if (arm && p.armhoogte < Hz + 120) b.aangepast(`Armleuning verhoogd naar ${Ha} mm (minstens 12 cm boven de zitting).`);
    if (arm && Ha > Hr - capT - 40) { Ha = Hr - capT - 40; b.aangepast(`Armleuning verlaagd naar ${Ha} mm: minstens 4 cm onder de afdekplank van de rugwand.`); }
    if (arm && Ha < Hz + 120) { b.melding('fout', 'Rugwand te laag voor armleuningen: hoger maken of zonder armleuningen.'); b.afgebroken = true; return; }
    const uM = opslag ? D : D - tc;                     // begin zitframe A en B (na het hoekframe)
    const eind = (L) => (arm ? L - wA : L - tc);        // einde zitframe
    const fout = [];
    if (D - tc - rbS < 400) fout.push('Diepte te klein voor een zitframe.');
    if (eind(La) - uM < 300 || eind(Lb) - uM < 300) fout.push(`Te kort voor deze diepte${arm ? ' en armleuningen' : ''}: minstens ${Math.ceil(uM + 300 + (arm ? wA : tc))} mm per kant.`);
    if (zr1 - 95 < 150) fout.push('Zithoogte te laag voor het frame.');
    if (Hr < Hz + 250) fout.push('Rugwand te laag: minstens 25 cm boven de zitting.');
    if (fout.length) { for (const f of fout) b.melding('fout', f); b.afgebroken = true; return; }

    // ---- hulpfuncties in (u, v)-coördinaten ----
    const P = (sw, u, v, z) => (sw ? [-v, -u, z] : [-u, -v, z]);   // 180° gedraaid: zitkant naar voren (−y) en naar links (−x)
    const doos = (a, c) => { const A = a, C = c; return { min: A.map((x, i) => Math.min(x, C[i])), max: A.map((x, i) => Math.max(x, C[i])) }; };
    const blok = (sw, naam, maat, a, c, extra = {}) => b.blok({ naam, doorsnede: maat, ...doos(P(sw, ...a), P(sw, ...c)), ...extra });
    const schroef = (sw, pos, dir, o) => b.schroef({ pos: P(sw, ...pos), dir: P(sw, ...dir), ...o });
    const steun = (pt, behalve) => b.delen.find((d) => d.soort !== 'bekleding' && !behalve.includes(d) && binnen(d, pt, -2));
    // aaneengesloten stukken langs s waar een (ander) onderdeel achter het punt zit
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
    const kort = tc + 30 <= 75 ? 'trallskruv' : 'konstruktionsskruv5';
    // plank [r0, r1] (dwars) over [s0, s1] (langs) vastzetten op alles wat erachter zit: per onderdeel
    // twee schroeven binnen de overlap – boven elkaar als het kan, anders naast elkaar
    const vOf = (sw) => (pt) => (sw ? -pt[0] : -pt[1]);
    const vast = (r0, r1, s0, s1, achter, tOf, plaats, alle, max = 99) => {
      const hw = r1 - r0, mid = (r0 + r1) / 2, per = new Map();
      for (const t of [r0 + 12, mid - hw / 4, mid, mid + hw / 4, r1 - 12]) for (const r of runs((x) => achter(x, t), s0, s1, alle)) {
        const e = per.get(r.d) ?? { a: r.a, c: r.c }; e.a = Math.min(e.a, r.a); e.c = Math.max(e.c, r.c); per.set(r.d, e);
      }
      for (const [d, r] of per) {
        const ts = [...d.onder, ...d.boven].map(tOf);
        const lo = Math.max(r0, Math.min(...ts)) + 8, hi = Math.min(r1, Math.max(...ts)) - 8;
        if (hi < lo) continue;
        const rijen = hw < 70 ? [(lo + hi) / 2] : hi - lo >= 30 ? [lo + 4, hi - 4] : [(lo + hi) / 2];
        for (const sm of posities(r).slice(0, max)) {
          const ss = rijen.length === 1 && hw >= 70 && r.c - r.a >= 40 ? [sm - 12, sm + 12].map((x) => Math.min(Math.max(x, r.a + 8), r.c - 8)) : [sm];
          for (const t of rijen) for (const x of ss) if (binnen(d, achter(x, t), -3)) plaats(x, t);
        }
      }
    };

    // ---- zitframe: palen op de hoeken, langs- en kopregels, dwarsregels ≤ 600 mm ----
    const frame = (sw, naam, u0, u1, v0, v1, dwars = true) => {
      b.begin(naam, 'palen 70×70 met regels 45×95; de palen zijn ook de pootjes');
      for (const uu of [u0, u1 - 70]) for (const vv of [v0, v1 - 70]) blok(sw, 'Poot', P70, [uu, vv, 0], [uu + 70, vv + 70, zr1]);
      for (const vv of [v0, v1 - 45]) {
        blok(sw, 'Langsregel', REG, [u0 + 70, vv, zr1 - 95], [u1 - 70, vv + 45, zr1]);
        for (const [uu, du] of [[u0, 1], [u1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uu, vv + 22.5, z], [du, 0, 0], { door: 70, ontvang: u1 - u0 - 140, inslag: 60, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
      }
      for (const uu of [u0, u1 - 45]) {
        blok(sw, 'Kopregel', REG, [uu, v0 + 70, zr1 - 95], [uu + 45, v1 - 70, zr1]);
        for (const [vv, dv] of [[v0, 1], [v1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uu + 22.5, vv, z], [0, dv, 0], { door: 70, ontvang: v1 - v0 - 140, inslag: 60, type: 'konstruktionsskruv6', label: 'poot–kopregel' });
      }
      const ud = [];
      if (dwars) {
        const n = Math.max(0, Math.ceil((u1 - u0 - 45) / 600) - 1);
        for (let i = 1; i <= n; i++) {
          const uc = u0 + 22.5 + (i * (u1 - u0 - 45)) / (n + 1);
          ud.push(uc);
          blok(sw, 'Dwarsregel', REG, [uc - 22.5, v0 + 45, zr1 - 95], [uc + 22.5, v1 - 45, zr1]);
          for (const [vv, dv] of [[v0, 1], [v1, -1]]) for (const z of [zr1 - 72, zr1 - 24]) schroef(sw, [uc, vv, z], [0, dv, 0], { door: 45, ontvang: v1 - v0 - 90, inslag: 70, type: 'konstruktionsskruv6', label: 'langsregel–dwarsregel' });
          if (u1 - u0 > 1300) for (const vv of [v0, v1 - 70]) {   // tussenpootjes onder lange frames
            blok(sw, 'Poot', P70, [uc - 35, vv, 0], [uc + 35, vv + 70, zr1 - 95]);
            const vr = vv === v0 ? v0 + 22.5 : v1 - 22.5;
            for (const du of [-15, 15]) schroef(sw, [uc + du, vr, zr1], [0, 0, -1], { door: 95, ontvang: zr1 - 95, inslag: 60, type: 'konstruktionsskruv6', label: 'langsregel–tussenpoot (onder de zitting)' });
          }
        }
      }
      b.eind();
      return { u0, u1, v0, v1, ud };
    };

    // ---- liggende planken (voorkant, rugwand, kopse kant) met schroeven in wat erachter zit ----
    const liggend = (sw, naam, u0, u1, vFace, dv, z0, z1, opts = {}) => {
      const planken = [];
      for (const q of verdeelPlanken(z0, z1, wP, 3, 60)) {
        const [va, vc] = dv > 0 ? [vFace, vFace + tc] : [vFace - tc, vFace];
        planken.push({ d: blok(sw, naam, plank, [u0, va, q.a0], [u1, vc, q.a1], { rip: q.rip, ripSneden: 1, ...(opts.extra ?? {}) }), q });
      }
      const alle = planken.map((x) => x.d);
      for (const { q } of planken) {
        const achter = vFace - dv * 6;                   // vFace = vlak tegen de ondergrond; de plank ligt aan de dv-kant
        vast(q.a0, q.a1, u0, u1, (x, z) => P(sw, x, achter, z), (pt) => pt[2], (x, z) => {
          if (opts.vanAchter) schroef(sw, [x, vFace - dv * 70, z], [0, dv, 0], { door: 70, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: opts.label });
          else schroef(sw, [x, vFace + dv * tc, z], [0, -dv, 0], { door: tc, ontvang: 45, inslag: 30, type: kort, label: opts.label });
        }, alle, opts.max);
      }
      return alle;
    };

    // ---- zitplanken in de lengte, van onderaf vast (verbergSchroeven) ----
    const zitting = (sw, u0, u1, naam = 'Zitplank') => {
      const uit = [];
      for (const q of verdeelPlanken(rb, D, wP, 5, 60)) uit.push({ d: blok(sw, naam, plank, [u0, q.a0, zr1], [u1, q.a1, Hz], { rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' }), q });
      const alle = uit.map((x) => x.d);
      for (const { q } of uit) {
        vast(q.a0, q.a1, u0, u1, (x, v) => P(sw, x, v, zr1 - 6), vOf(sw), (x, v) => schroef(sw, [x, v, Hz], [0, 0, -1], { door: tc, ontvang: 95, inslag: 30, type: 'konstruktionsskruv5', label: 'zitplank–frame' }), alle);
      }
      return alle;
    };

    // ---- rugwand langs een kant ----
    const hTop = Hr - capT;
    const rugwand = (sw, L, uBuiten0, uStaander0, uBinnen0, uCap0) => {
      b.begin(`Rugwand ${sw ? 'B' : 'A'}`, 'staanders 45×70, liggende planken voor en achter, afdekplank');
      const n = Math.max(2, Math.ceil((L - 45 - uStaander0) / 600) + 1);
      const us = Array.from({ length: n }, (_, i) => uStaander0 + (i * (L - 45 - uStaander0)) / (n - 1));
      for (const u of us) blok(sw, 'Rugstaander', ST, [u, tc, 0], [u + 45, rbS, hTop]);
      // binnenkant (boven de zitting): van achteren door de staander geschroefd, vóór de buitenbekleding
      liggend(sw, 'Rugplank', uBinnen0, L, rbS, 1, Hz, hTop, { vanAchter: true, label: 'rugplank–staander (van achteren, vóór de buitenbekleding)' });
      liggend(sw, 'Rugbekleding achter', uBuiten0, L, tc, -1, 50, hTop, { label: 'achterbekleding–staander' });
      b.blok({ naam: 'Afdekplank', doorsnede: capMaat, rip: capRip, ripSneden: capRip ? 1 : 0, ...doos(P(sw, uCap0, -ovC, hTop), P(sw, L + ovC, rb + ovC, Hr)), opmerking: 'randen afronden, kopse kant schuin' });
      for (const u of us) for (const dv of [-15, 15]) schroef(sw, [u + 22.5, tc + 35 + dv, Hr], [0, 0, -1], { door: capT, ontvang: hTop, inslag: 50, type: 'konstruktionsskruv5', label: 'afdekplank–staander' });
      b.eind();
      return us;
    };

    // ---- armleuningkast aan het uiteinde van een kant ----
    const armkast = (sw, L) => {
      const hA = Ha - capT, u0 = L - wA, up = L - tc - 70;
      b.begin(`Armleuning ${sw ? 'B' : 'A'}`, 'twee palen, twee regels, planken rondom en een afdekplank');
      for (const vv of [rb, D - tc - 70]) blok(sw, 'Armpoot', P70, [up, vv, 0], [up + 70, vv + 70, hA]);
      for (const z0 of [120, hA - 45]) {
        blok(sw, 'Armregel', ST, [up, rb + 70, z0], [up + 70, D - tc - 70, z0 + 45]);
        for (const [vv, dv] of [[rb, 1], [D - tc, -1]]) for (const du of [-15, 15]) schroef(sw, [up + 35 + du, vv, z0 + 22.5], [0, dv, 0], { door: 70, ontvang: D - tc - rb - 140, inslag: 50, type: 'konstruktionsskruv6', label: 'armpoot–armregel' });
      }
      // binnenkant: van binnenuit door paal/regel (vóór de buitenbekleding)
      const binnenPl = [];
      for (const q of verdeelPlanken(rb, D - tc, wP, 3, 60)) binnenPl.push({ d: blok(sw, 'Armbekleding binnen', plank, [u0, q.a0, 50], [u0 + tc, q.a1, hA], { rip: q.rip, ripSneden: 1 }), q });
      const buitenPl = [];
      for (const q of verdeelPlanken(rb, D, wP, 3, 60)) buitenPl.push({ d: blok(sw, 'Armbekleding buiten', plank, [L - tc, q.a0, 50], [L, q.a1, hA], { rip: q.rip, ripSneden: 1 }), q });
      const voor = blok(sw, 'Armbekleding voor', plank, [u0, D - tc, 50], [L - tc, D, hA], { rip: wA - tc < wP - 0.5 ? wA - tc : undefined, ripSneden: 1 });
      const pl = [...binnenPl, ...buitenPl].map((x) => x.d).concat([voor]);
      for (const [lijst, binnenkant] of [[binnenPl, true], [buitenPl, false]]) for (const { q } of lijst)
        vast(q.a0, q.a1, 50, hA, (z, v) => P(sw, up + 35, v, z), vOf(sw), (z, v) => {
          if (binnenkant) schroef(sw, [L - tc, v, z], [-1, 0, 0], { door: 70, ontvang: tc, inslag: tc - 6, type: 'konstruktionsskruv5', label: 'armbekleding binnen–paal (van binnenuit, vóór de buitenbekleding)' });
          else schroef(sw, [L, v, z], [-1, 0, 0], { door: tc, ontvang: 70, inslag: 30, type: kort, label: 'armbekleding buiten–paal/regel' });
        }, pl);
      for (const z of [150, hA - 100]) schroef(sw, [up + 35, D, z], [0, -1, 0], { door: tc, ontvang: 70, inslag: 30, type: kort, label: 'armbekleding voor–paal' });
      const afs = { richting: P(sw, 0, 1, 0), maat: 15 };
      b.blok({ naam: 'Armleuning', doorsnede: capMaat, rip: capRip, ripSneden: capRip ? 1 : 0, afschuin: afs, ...doos(P(sw, u0 - ovC, rb, hA), P(sw, L + ovC, D + 15, Ha)), opmerking: 'bovenkant afronden; voorkant 15 mm afgeschuind' });
      for (const vv of [rb, D - tc - 70]) for (const du of [-15, 15]) schroef(sw, [up + 35 + du, vv + 35, Ha], [0, 0, -1], { door: capT, ontvang: hA, inslag: 50, type: 'konstruktionsskruv5', label: 'armleuning–paal' });
      b.eind();
      // zitframe aan de armkast: door de eindpaal van het frame en de binnenbekleding in de armpaal
      // v midden in een binnenplank (niet in een spleet) en binnen beide palen
      const inPlank = (v) => binnenPl.some(({ q }) => v >= q.a0 + 10 && v <= q.a1 - 10);
      const kies = (lo, hi) => { for (let d = 0; d <= (hi - lo) / 2; d += 2) for (const v of [(lo + hi) / 2 - d, (lo + hi) / 2 + d]) if (inPlank(v)) return v; return null; };
      for (const v of [kies(D - tc - 60, D - tc - 10), kies(rb + 10, rbS + 60)].filter((x) => x !== null)) for (const z of [140, zr1 - 140]) schroef(sw, [u0 - 70, v, z], [1, 0, 0], { door: 70 + tc, ontvang: 70, inslag: 45, type: 'konstruktionsskruv6', label: 'zitframe–armkast' });
    };

    // ================= opbouw =================
    const zijden = [{ sw: false, L: La }, { sw: true, L: Lb }];
    // hoekframe
    const C = frame(false, opslag ? 'Hoekframe (opslag)' : 'Hoekframe', rbS, D - tc, rbS, D - tc, !opslag);
    // zitframes A en B, vast aan het hoekframe
    const frames = zijden.map(({ sw, L }) => frame(sw, `Zitframe ${sw ? 'B' : 'A'}`, uM, eind(L), rbS, D - tc));
    for (const { sw } of zijden) for (const v of [rbS + 35, D - tc - 35]) for (const z of [140, zr1 - 140]) schroef(sw, [uM + 70, v, z], [-1, 0, 0], { door: 70 + (opslag ? tc : 0), ontvang: 70, inslag: 45, type: 'konstruktionsskruv6', label: 'zitframe–hoekframe' });
    // rugwanden (A loopt door tot in de hoek, B sluit erop aan)
    const usA = rugwand(false, La, 0, tc, rbS, -ovC);
    const usB = rugwand(true, Lb, tc, tc + 70, rb, rb + ovC);
    // rugwand aan de zitframes (van achteren door de staander in regel of paal)
    for (const [{ sw }, us] of [[zijden[0], usA], [zijden[1], usB]]) for (const u of us) for (const z of [zr1 - 47, 160]) {
      if (!steun(P(sw, u + 22.5, rbS + 10, z), [])) continue;
      schroef(sw, [u + 22.5, tc, z], [0, 1, 0], { door: 70, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'rugstaander–zitframe (vóór de buitenbekleding)' });
    }
    // opslag in de hoek: tussenwanden, latten bodem, deksel
    if (opslag) {
      b.begin('Kussenopslag', 'tussenwanden naar de zitframes en een bodem van latten (spleten voor afwatering)');
      liggend(false, 'Tussenwand opslag', rbS, D - tc, D - tc, 1, 50, zr1, { label: 'tussenwand–hoekframe' });
      liggend(true, 'Tussenwand opslag', rbS, D - tc, D - tc, 1, 50, zr1, { label: 'tussenwand–hoekframe' });
      for (const y0 of [rbS, D - tc - 45]) {
        blok(false, 'Bodemregel', '45x45', [rbS + 70, y0, 40], [D - tc - 70, y0 + 45, 85]);
        for (const [x, d] of [[rbS, 1], [D - tc, -1]]) schroef(false, [x, y0 + 22.5, 62.5], [d, 0, 0], { door: 70, ontvang: 45, inslag: 40, type: 'konstruktionsskruv6', label: 'paal–bodemregel' });
      }
      const lat = ['28x70', '22x95', '45x70'].find(ok) ?? '45x70', { t: tl, w: wl } = parseMaat(lat);
      for (const q of verdeelPlanken(rbS + 70, D - tc - 70, wl, 15)) {
        blok(false, 'Bodemlat', lat, [q.a0, rbS, 85], [q.a1, D - tc, 85 + tl], { rip: q.rip, ripSneden: 1 });
        const xm = (q.a0 + q.a1) / 2, dxs = q.a1 - q.a0 >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
        for (const y of [rbS + 22.5, D - tc - 22.5]) for (const dx of dxs) schroef(false, [xm + dx, y, 85 + tl], [0, 0, -1], { door: tl, ontvang: 45, inslag: 25, type: 'konstruktionsskruv5', label: 'bodemlat–bodemregel' });
      }
      b.eind();
      b.begin('Deksel opslag', 'planken op twee klampen; scharnieren aan de rugwand');
      const kl = [rbS + 80, D - tc - 80 - 45];          // vrij van de hoekpalen
      for (const xk of kl) blok(false, 'Dekselklamp', '45x70', [xk, rbS + 50, zr1 - 70], [xk + 45, D - tc - 50, zr1]);
      for (const q of verdeelPlanken(rb, D, wP, 5, 60)) {
        blok(false, 'Dekselplank', plank, [rb, q.a0, zr1], [D, q.a1, Hz], { rip: q.rip, ripSneden: 1, opmerking: 'randen afronden' });
        const lo = Math.max(q.a0, rbS + 50) + 12, hi = Math.min(q.a1, D - tc - 50) - 12;
        if (hi >= lo) for (const xk of kl) for (const y of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) schroef(false, [xk + 22.5, y, Hz], [0, 0, -1], { door: tc, ontvang: 70, inslag: 30, type: 'konstruktionsskruv5', label: 'dekselplank–klamp' });
      }
      b.gat({ pos: P(false, (rb + D) / 2, D - 40, Hz), dir: [0, 0, -1], d: 30, L: tc, label: 'greepgat Ø30' });
      b.eind();
      b.artikel('gangjarn75', 2, 'deksel aan de rugwand (achterrand)');
      b.infoRegel('Kussenopslag', `${Math.round(D - tc - rbS - 140)} × ${Math.round(D - tc - rbS - 140)} × ${Math.round(zr1 - 85 - tl)} mm binnen; deksel ${Math.round(D - rb)} × ${Math.round(D - rb)} mm`);
    }
    // voorkant, zitting, uiteinden
    for (const [i, { sw, L }] of zijden.entries()) {
      const fr = frames[i];
      const uV0 = sw ? D : D - tc;                       // A loopt door tot in de binnenhoek, B sluit erop aan
      b.begin(`Voorkant ${sw ? 'B' : 'A'}`, 'liggende planken op de palen');
      liggend(sw, 'Voorbekleding', uV0, arm ? L - wA : L, D - tc, 1, 50, zr1, { label: 'voorbekleding–paal' });
      b.eind();
      zitting(sw, sw ? D : opslag ? D : rb, arm ? L - wA : L);
      if (arm) armkast(sw, L);
    }
    if (!arm) {
      // kopse kant: liggende planken over de diepte (u en v verwisseld t.o.v. de voorkant)
      for (const { sw, L } of zijden) {
        const planken = [];
        for (const q of verdeelPlanken(50, zr1, wP, 3, 60)) planken.push({ d: blok(sw, 'Kopse bekleding', plank, [L - tc, rbS, q.a0], [L, D - tc, q.a1], { rip: q.rip, ripSneden: 1 }), q });
        const alle = planken.map((x) => x.d);
        for (const { q } of planken) {
          const zc = (q.a0 + q.a1) / 2, hw = q.a1 - q.a0, dzs = hw >= 70 ? [-hw / 4, hw / 4] : [0];
          for (const r of runs((v) => P(sw, L - tc - 6, v, zc), rbS, D - tc, alle)) for (const v of posities(r)) for (const dz of dzs) {
            if (!binnen(r.d, P(sw, L - tc - 6, v, zc + dz), -3)) continue;
            schroef(sw, [L, v, zc + dz], [-1, 0, 0], { door: tc, ontvang: 45, inslag: 30, type: kort, label: 'kopse bekleding–paal/regel' });
          }
        }
      }
    }

    // ---- sterkte ----
    const spanMax = Math.max(...[...(opslag ? [] : [C]), ...frames].map((f) => { const us = [f.u0 + 22.5, ...f.ud, f.u1 - 22.5]; return Math.max(...us.slice(1).map((u, i) => u - us[i])); }));
    b.buiging({ naam: 'Zitplank (persoon 100 kg op 2 planken)', L: spanMax, t: tc, w: wP, n: 2, P: 1000 });
    if (opslag) b.buiging({ naam: 'Dekselplank (persoon 100 kg)', L: D - tc - 80 - 45 - (rbS + 80), t: tc, w: wP, n: 2, P: 1000 });

    // ---- maten, info, stappen ----
    b.maat('voor', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'onder', 0);
    b.maat('voor', P(false, 0, 0, 0), P(false, 0, 0, Hr), 'v', 'links', 0);
    b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Hz), 'v', 'rechts', 0);
    if (arm) b.maat('voor', P(false, La, 0, 0), P(false, La, 0, Ha), 'v', 'rechts', 1);
    b.maat('zij', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'h', 'onder', 0);
    b.maat('boven', P(false, 0, 0, 0), P(false, 0, D, 0), 'v', 'links', 1);
    b.maat('boven', P(false, 0, 0, 0), P(false, La, 0, 0), 'h', 'boven', 0);
    b.maat('boven', P(false, 0, 0, 0), P(false, 0, Lb, 0), 'v', 'links', 0);
    const kA = Math.round((arm ? La - wA : La) - rb), kB = Math.round((arm ? Lb - wA : Lb) - D);
    b.infoRegel('Buitenmaat', `${La} × ${Lb} mm, diepte ${D}, rug ${Hr} mm`);
    b.infoRegel('Zitting', `${Hz} mm hout (+ kussen ± 100 mm), zitdiepte ${Math.round(D - rb)} mm`);
    b.infoRegel('Kussens (zit)', `lange kant ${kA} × ${Math.round(D - rb)} mm${opslag ? ' (zonder hoek)' : ''}, korte kant ${kB} × ${Math.round(D - rb)} mm${opslag ? `, hoek (deksel) ${Math.round(D - rb)} × ${Math.round(D - rb)} mm` : ''}`);
    b.melding('info', 'Zet de bank op tegels of op rubberen doppen onder de palen, zodat de pootjes niet in het natte gras staan. Kussens bij regen binnen of in de opslag bewaren.');
    b.stap('Zaag palen, regels en planken volgens de zaaglijst; rond alle zichtbare randen af en schuur.');
    b.stap('Maak de zitframes (hoekframe, lange en korte kant): palen op de hoeken, langs- en kopregels ertussen met 2 constructieschroeven per eind, dwarsregels om de max. 60 cm.');
    b.stap('Zet de frames in een L op een vlakke ondergrond, waterpas, en schroef ze aan elkaar (zitframe–hoekframe).');
    b.stap('Bouw de rugwanden: staanders op 60 cm, schroef de rugplanken (boven de zitting) van achteren door de staanders, zet de staanders vast aan de zitframes en schroef daarna de achterbekleding erop.');
    if (arm) b.stap('Bouw de armleuningkasten: palen met twee regels, binnenbekleding van binnenuit vastzetten, kast tegen het zitframe schroeven, dan buiten- en voorbekleding.');
    b.stap('Schroef de voorbekleding op de palen (onderste plank 5 cm vrij van de grond, de palen zijn de pootjes).');
    b.stap('Leg de zitplanken met 5 mm spleet en schroef ze van onderaf door de regels vast. Afdekplanken van rugwand en armleuningen van onderaf via klosjes vastzetten.');
    if (opslag) b.stap('Kussenopslag: tussenwanden op het hoekframe, bodemregels en -latten (met spleten), deksel van planken op twee klampen; met twee scharnieren aan de rugwand.');
  },
};

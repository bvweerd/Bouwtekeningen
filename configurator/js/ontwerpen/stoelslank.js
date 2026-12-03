// Stoel met slanke rug: de rugstijlen staan binnen de achterpoten (de rug is niet breder dan de zitting), zoals bij
// de meeste gekochte keukenstoelen; de rugplanken zijn even breed als de zitting. Naast de gewone `stoel` (rugstijlen buiten de poten).
//  - achterpoten lopen door tot de bovenkant van de zitting (kopse kant gelijk met de zitting, randen gebroken);
//  - rugstijl 45 × 45 tegen de binnenkant van de achterpoot, van buiten door de poot geschroefd (verzonken, gestopt
//    met een houtplugje) en verlijmd; bovenkant achter afgeschuind;
//  - achterzarge tussen de rugstijlen (schuin geschroefd + lijm), zij- en voorzarges met hoekklossen;
//  - zitting verlijmd op hoekbalkjes; achter een gerepte strook tussen de stijlen (de uitsparing voor de stijlen).
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { assen, hoekklos, verdeling } from '../bouwstenen/basis.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

export default {
  id: 'stoelslank',
  categorie: 'Keuken & eetkamer',
  naam: 'Stoel met slanke rug',
  sv: 'Köksstol',
  buiten: false,
  beschrijving: 'Eetkamerstoel met de rugstijlen binnen de achterpoten: de rugplanken zijn even breed als de zitting en de stoel oogt slanker. Achterpoten tot in de zitting, verlijmde zitting, schuine rug; geen zichtbare schroeven (houtplugjes aan de buitenkant van de achterpoten).',
  parameters: [
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 520, stap: 10, standaard: 440 },
    { id: 'diepte', label: 'Diepte zitting', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 480, stap: 10, standaard: 420 },
    { id: 'hoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 420, max: 480, stap: 10, standaard: 450 },
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 95, max: 110, stap: 1, standaard: 103, hint: 'hoek tussen zitting en rug' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 500, stap: 10, standaard: 380, hint: 'langs de rug, vanaf de zitting' },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const A = assen(b);
    const pp = 45, poot = '45x45', zarge = '21x69', tz = 21, wz = 69, terug = 5, ov = 15, tt = 21;
    const X = p.breedte / 2, H = p.hoogte, hp = H - tt, zS = hp - wz;   // zS: onderkant zarges = onderkant rugstijl
    const Ys0 = -p.diepte / 2, yo = p.diepte / 2, Yv = Ys0 + ov;          // voorkant zitting, achterkant, voorkant voorpoot
    const beta = rad(p.rughoek - 90), tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
    const wh = pp / cb;                                                    // horizontale breedte van de schuine stijl
    const voorvlak = (z) => yo - pp + (z - hp) * tb;                       // voorkant rugstijl: bij de zarge gelijk met de poot
    const kd = pp - tz - terug;                                            // hoekklos binnen de schaduw van de poot (19)
    const zk = hp - 33;                                                    // hoekklossen eindigen onder de hoekbalkjes
    const klosExtra = { rip: kd, ripSneden: 1 };
    const xIn = X - terug - tz;                                            // binnenkant zijzarge
    // achterzarge: binnen het deel van de stijl dat over de hele zargehoogte bestaat
    const ya1 = voorvlak(zS) + wh - 1, ya0 = ya1 - tz;
    if (ya0 < voorvlak(hp) + 0.5) { b.melding('fout', 'Rughoek te groot voor de achterzarge tussen de stijlen.'); b.afbreken(); return; }

    // ---- zijframes: voorpoot + achterpoot + zijzarge, rugstijl tegen de achterpoot ----
    const nr0 = 60 / cb, rp = '21x95', { t: tr, w: wr } = parseMaat(rp), sp = 10;
    const nr = Math.max(2, Math.floor((p.rughoogte - 60 + sp) / (wr + sp)));
    const rugTop = H + (nr0 + nr * (wr + sp) - sp) * cb;
    const plugs = [];
    for (const s of [1, -1]) {
      b.begin('Zijframe met rugstijl', 'voorpoot, achterpoot en zijzarge met hoekklossen; rugstijl binnen tegen de achterpoot (lijm + houtplugjes)');
      const xp = s > 0 ? X - pp : -X;
      b.blok({ naam: 'Voorpoot', doorsnede: poot, min: [xp, Yv, 0], max: [xp + pp, Yv + pp, hp], afschuin: { richting: [0, 0, -1], maat: 3 }, opmerking: 'randen licht afgerond, onderkant rondom 3 mm afgeschuind' });
      b.blok({ naam: 'Achterpoot', doorsnede: poot, min: [xp, yo - pp, 0], max: [xp + pp, yo, H], afschuin: [{ richting: [0, 0, -1], maat: 3 }, { richting: [0, 0, 1], maat: 2 }], opmerking: 'tot de bovenkant van de zitting; kopse kant boven 2 mm afgeschuind' });
      const xz = s > 0 ? xIn : -xIn - tz;
      b.blok({ naam: 'Zarge zij', doorsnede: zarge, min: [xz, Yv + pp, zS], max: [xz + tz, yo - pp, hp], opmerking: `${terug} mm terug van de buitenkant van de poten` });
      for (const [ya, e] of [[Yv + pp, -1], [yo - pp - 45, 1]]) {
        const xa = s > 0 ? xIn - kd : -xIn;
        hoekklos(A, { van: [xa, ya, zS], tot: [xa + kd, ya + 45, zk], extra: klosExtra, doelen: [{ dir: [s, 0, 0], dikte: tz, label: 'klos–zarge' }, { dir: [0, e, 0], dikte: pp, label: 'klos–poot' }] });
      }
      // rugstijl binnen tegen de achterpoot; bovenkant achter afgeschuind (c = 12)
      const xs = s > 0 ? X - 2 * pp : -X + pp, c = 12;
      const F = [voorvlak(rugTop), rugTop], Bk = [F[0] + pp * cb, F[1] - pp * sb];
      const P = (yz) => [xs, yz[0], yz[1]];
      b.deel({ naam: 'Rugstijl', doorsnede: poot, poly: [P([voorvlak(zS), zS]), P([voorvlak(zS) + wh, zS]), P([Bk[0] - c * sb, Bk[1] - c * cb]), P([Bk[0] - c * cb, Bk[1] + c * sb]), P(F)], n: [1, 0, 0], as: norm([0, tb, 1]), lengte: (rugTop - zS) / cb, hoekA: p.rughoek - 90, hoekB: 0, opmerking: `onderkant onder ${p.rughoek - 90}° (horizontaal in het werk), bovenkant haaks met de achterhoek 12 mm afgeschuind; binnen tegen de achterpoot` });
      // van buiten door de achterpoot in de stijl, verzonken en gestopt (houtplugje) + lijm
      for (const z of [zS + 15, (zS + H) / 2, H - 15]) {
        const y0 = Math.max(voorvlak(z), yo - pp) + 8, y1 = Math.min(voorvlak(z) + wh, yo) - 8;
        b.schroef({ pos: [s * X, (y0 + y1) / 2, z], dir: [-s, 0, 0], door: pp, inslag: 25, type: 'konstruktionsskruv5', label: 'achterpoot–rugstijl (van buiten, verzonken + houtplugje, + lijm)' });
        plugs.push(z);
      }
      b.lijmLijn([s * (X - pp), yo - pp / 2, zS], [s * (X - pp), yo - pp / 2, H]);
      b.lijmen(1);
      b.eind();
    }
    b.artikel('houtdeuvel', plugs.length, 'houtplugjes Ø10 over de verzonken schroeven in de achterpoten (inlijmen, gelijk schaven)');

    // ---- voorzarge (hoekklossen) en achterzarge tussen de stijlen (schuin geschroefd) ----
    b.blok({ naam: 'Zarge voor', doorsnede: zarge, min: [-(X - pp), Yv + terug, zS], max: [X - pp, Yv + terug + tz, hp] });
    for (const e of [1, -1]) {
      const xa = e > 0 ? X - pp - 45 : -(X - pp);
      hoekklos(A, { van: [xa, Yv + terug + tz, zS], tot: [xa + 45, Yv + terug + tz + kd, zk], extra: klosExtra, doelen: [{ dir: [0, -1, 0], dikte: tz, label: 'klos–zarge' }, { dir: [e, 0, 0], dikte: pp, label: 'klos–poot' }] });
    }
    const xa = X - 2 * pp;
    b.blok({ naam: 'Zarge achter', doorsnede: zarge, min: [-xa, ya0, zS], max: [xa, ya1, hp], opmerking: 'tussen de rugstijlen; uiteinden schuin geschroefd + lijm' });
    for (const e of [1, -1]) for (const z of [zS + 20, hp - 20]) {
      const d = norm([e, 0.3, 0]);
      b.schroef({ pos: [e * (xa - 32), ya0, z], dir: d, door: 33, inslag: 30, type: 'konstruktionsskruv5', label: 'achterzarge–rugstijl (schuin geschroefd, + lijm)' });
    }
    b.lijmen(2);

    // ---- hoekbalkjes 21 × 33 onder de zitting (zij en voor); de zitting wordt er van onderaf door geschroefd ----
    const hb = (naam, min, max, dir, n, lang) => {
      b.blok({ naam, doorsnede: '21x33', min, max, opmerking: 'tegen de zarge, bovenkant gelijk; lijmen en schroeven' });
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const pos = lang ? [min[0] + f * (max[0] - min[0]), dir[1] > 0 ? min[1] : max[1], hp - 16.5] : [dir[0] > 0 ? min[0] : max[0], min[1] + f * (max[1] - min[1]), hp - 16.5];
        b.schroef({ pos, dir, door: 21, inslag: 14, type: 'traskruv', label: 'hoekbalkje–zarge (+ lijm)' });
      }
    };
    const yhb1 = voorvlak(hp - 33) - 2;                                   // vrij van de schuine rugstijl
    for (const s of [1, -1]) {
      const x0 = s > 0 ? xIn - 21 : -xIn;
      hb('Hoekbalkje zij', [x0, Yv + terug + tz + 21, hp - 33], [x0 + 21, yhb1, hp], [s, 0, 0], 2, false);
    }
    hb('Hoekbalkje voor', [-(xIn - 21), Yv + terug + tz, hp - 33], [xIn - 21, Yv + terug + tz + 21, hp], [0, -1, 0], 3, true);

    // ---- zitting: verlijmde planken over de volle breedte tot de achterpoten, strook tussen de stijlen ----
    b.begin('Zitting', 'planken verlijmd, achter een gerepte strook tussen de rugstijlen; van onderaf geschroefd');
    const pl = verdeling(Ys0, yo - pp, 95, 0, 'vol');
    for (const q of pl) {
      b.blok({ naam: 'Zitplank', zicht: 'boven', verlijmd: true, doorsnede: '21x95', rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [-X, q.a0, hp], max: [X, q.a1, H], opmerking: 'verlijmd; voorkant en zijkanten afgerond' });
      for (const s of [1, -1]) {
        const lo = Math.max(q.a0, Yv + terug + tz + 21) + 12, hi = Math.min(q.a1, yhb1) - 12;
        if (hi < lo) continue;
        const ys = hi - lo > 30 ? [lo, hi] : [(lo + hi) / 2];
        for (const y of ys) b.schroef({ pos: [s * (xIn - 10.5), y, hp - 33], dir: [0, 0, 1], door: 33, inslag: 12, type: 'traskruv', label: 'hoekbalkje–zitting (van onderaf)' });
      }
      if (q.a0 < Yv + terug + tz + 21) for (const x of [-(xIn - 21) / 2, (xIn - 21) / 2]) b.schroef({ pos: [x, Yv + terug + tz + 10.5, hp - 33], dir: [0, 0, 1], door: 33, inslag: 12, type: 'traskruv', label: 'hoekbalkje–zitting (van onderaf)' });
    }
    b.blok({ naam: 'Zitstrook achter', zicht: 'boven', verlijmd: true, doorsnede: '21x95', rip: pp, ripSneden: 1, min: [-xa, yo - pp, hp], max: [xa, yo, H], opmerking: `geript op ${pp} mm; vult de zitting tussen de rugstijlen, verlijmd met de achterste zitplank` });
    for (const x of [-xa / 2, 0, xa / 2]) b.schroef({ pos: [x, (ya0 + Math.min(ya1, yo)) / 2, zS], dir: [0, 0, 1], door: wz, inslag: 11, type: 'konstruktionsskruv5', label: 'achterzarge–zitstrook (van onderaf)' });
    b.lijmen(2);
    b.eind();

    // ---- rugplanken vóór de stijlen, van achteren geschroefd ----
    const d = [0, sb, cb], nV = [0, -cb, sb], XR = X;                    // rug even breed als de zitting (boven de zitting zit de poot er niet)
    for (let i = 0; i < nr; i++) {
      const sa = nr0 + i * (wr + sp), se = sa + wr;
      const Q = (s2, x) => [x, voorvlak(H) + s2 * d[1] + nV[1] * tr, H + s2 * d[2] + nV[2] * tr];
      b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: rp, poly: [Q(sa, -XR), Q(sa, XR), Q(se, XR), Q(se, -XR)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], lengte: 2 * XR, opmerking: i === nr - 1 ? 'bovenkant afgerond' : 'randen licht afgerond' });
      const sm = (sa + se) / 2;
      for (const s of [1, -1]) for (const f of [-0.22, 0.22]) {
        const ss = sm + f * wr;
        const voor = [s * (X - 1.5 * pp), voorvlak(H) + ss * d[1] + nV[1] * tr, H + ss * d[2] + nV[2] * tr];
        b.schroef({ pos: voor.map((v, k) => v - nV[k] * (tr + pp)), dir: nV, door: pp, ontvang: tr, inslag: tr - 6, type: 'konstruktionsskruv5', label: 'rugstijl–rugplank (van achteren)' });
      }
    }
    b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * (X - 1.5 * pp), t: tr, w: wr, n: 2, P: 400 });
    b.buiging({ naam: 'Zitting (persoon 100 kg)', L: 2 * (xIn - 10.5), t: tt, w: yo - pp - Ys0, n: 1, P: 1000 });
    b.kantel({ naam: 'achterover leunen (20 kg horizontaal tegen de rug, met persoon van 80 kg)', P: 200, armLast: rugTop, armGewicht: Math.max(1, yo), extraKg: 80, advies: 'Kleinere rughoek of lagere rug.' });

    // ---- maten en info ----
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, Ys0, 0], [0, yo, 0], 'h', 'onder', 0);
    b.maat('zij', [0, yo + 150, 0], [0, yo + 150, rugTop], 'v', 'rechts', 0);
    b.tekst('zij', [0, voorvlak(H) + 60, H + 90], `${p.rughoek}°`);
    b.infoRegel('Rug', `${nr} planken ${rp.replace('x', ' × ')} zo breed als de zitting, ${p.rughoek}° t.o.v. de zitting, bovenkant ${Math.round(rugTop)} mm`);

    b.stap('Zaag poten, zarges, hoekklossen (45 × 45 geript op 19), hoekbalkjes 21 × 33, zitplanken en rugdelen. Rugstijlen: onderkant onder de rughoek, bovenkant haaks en de achterhoek 12 mm afschuinen.');
    b.stap('Lijm de zitplanken tot een paneel (lijmklemmen) en lijm de gerepte strook achter tussen de stijlen ertegen; schuur vlak en rond de voorkant en zijkanten af.');
    b.stap('Zijframes: voorpoot, achterpoot en zijzarge (5 mm terug) met hoekklossen. Lijm de rugstijl binnen tegen de achterpoot (onderkant gelijk met de zarge, voorkant bij de zarge gelijk met de poot) en schroef van buiten door de poot: verzonken boren Ø10, houtplugje erin lijmen en gelijk schaven.');
    b.stap('Zet de voorzarge met hoekklossen tussen de voorpoten en de achterzarge tussen de rugstijlen (lijm, 2 schroeven schuin per kant). Lijm en schroef de hoekbalkjes tegen de zarges.');
    b.stap('Leg de zitting erop en schroef van onderaf door de hoekbalkjes en de achterzarge. Schroef daarna de rugplanken van achteren door de rugstijlen, van onder naar boven met afstandhouders van 10 mm.');
  },
};

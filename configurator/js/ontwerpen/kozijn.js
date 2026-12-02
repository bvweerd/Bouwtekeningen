// Kozijnen met binnendeur, buitendeur of raam (Zweedse modulmaten).
//  - maten vanuit de muuropening (modul): karmyttermått = modul − 10 (5 mm stelruimte rondom)
//  - karm van snickerivirke 45 × muurdikte, stoplat 15 × 27, foderlijsten 12 × 56 met verstek aan
//    beide kanten, karmskruv achter de stoplat (onzichtbaar); de muur wordt grijs getoond
//  - deur: stijl-en-regel 45 mm met vullingen van verlijmde planken 15 × 95 tussen latten 15 × 27
//    (of glas boven), blinde deuvels + lijm, 3 scharnieren, slot op 1000 mm
//  - buitendeur: tröskel met afschot en waterhol, regenlat, tochtstrip, draait naar buiten (Zweeds)
//  - raam: schuine onderdorpel met waterslag, draairaam 45 × 70, 2-glas tussen glaslatten 12 × 44
import { verdeling } from '../bouwstenen/basis.js';

const GROEPEN = () => ['snickeri', 'planhyvlat'];
const MUUR = '#cfcfcf';

/** Karm in de opening; front = y < 0. Geeft binnenmaten terug. */
function karm(b, { B, Hk, D, z0 = 0, onderdorpel = null, stopY, post = false, foder = true }) {
  const xi = B / 2 - 45, maat = `45x${D}`;
  b.begin('Karm', 'stijlen, dorpels en stoplat; achter de stoplat met karmskruv in de muur');
  for (const s of [1, -1]) b.blok({ naam: 'Karmstijl', doorsnede: maat, min: [s > 0 ? xi : -B / 2, -D / 2, z0], max: [s > 0 ? B / 2 : -xi, D / 2, z0 + Hk] });
  b.blok({ naam: 'Bovendorpel', doorsnede: maat, min: [-xi, -D / 2, z0 + Hk - 45], max: [xi, D / 2, z0 + Hk] });
  // stijl–dorpel: van buitenaf door de stijl (zit na montage tegen de muur)
  for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + Hk - 22.5], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–bovendorpel (buitenkant, tegen de muur) + lijm' });
  b.lijm += 2;
  let zBin = z0;
  if (onderdorpel) {
    const { h, afschot } = onderdorpel, ya = -D / 2 + 45;     // voorste deel loopt af naar buiten
    const P = (y, z) => [-xi, y, z0 + z];
    b.deel({ naam: onderdorpel.naam, doorsnede: maat, poly: [P(-D / 2, 0), P(D / 2, 0), P(D / 2, h), P(ya, h), P(-D / 2, h - afschot)], n: [1, 0, 0], as: [0, 1, 0], verschuif: Array(5).fill([2 * xi - 45, 0, 0]), lengte: 2 * xi, opmerking: `uit ${maat.replace('x', ' × ')} geschaafd tot ${h} mm hoog; bovenkant voor ${Math.round(afschot)} mm afschot naar buiten; waterhol (groef 6 × 6) aan de onderkant, 15 mm achter de voorkant` });
    // dorpel als langsdeel: lengte is de breedte – doorsnede en lengte via deel; schroeven door de stijlen
    for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + h / 2], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–onderdorpel (buitenkant, tegen de muur) + lijm' });
    b.lijm += 2;
    zBin = z0 + h;
  }
  const zTop = z0 + Hk - 45;
  // middenpost (raam met 2 vakken)
  if (post) {
    b.blok({ naam: 'Karmpost', doorsnede: maat, min: [-22.5, -D / 2, zBin], max: [22.5, D / 2, zTop] });
    for (const z of [zBin - 5, zTop + 5]) for (const dy of [-D / 4, D / 4]) b.gat({ pos: [0, dy, z < zTop ? z - 40 : z + 40], dir: [0, 0, z < zTop ? 1 : -1], d: 10, L: 80, label: 'deuvel Ø10 + lijm (karmpost)' });
    b.lijm += 2;
  }
  // stoplat 15 × 27 rondom (achter het blad / raam), met afwerknagels + lijm
  const stops = [];
  const lat = (min, max, gat) => { stops.push(b.blok({ naam: 'Stoplat', doorsnede: '15x27', groepen: ['planhyvlat'], min, max })); b.gat(gat); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi - 15 : -xi;
    lat([x0, stopY, zBin + (onderdorpel ? 0 : 0)], [x0 + 15, stopY + 27, zTop], { pos: [s * (xi - 15), stopY + 13.5, (zBin + zTop) / 2], dir: [s, 0, 0], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (post) {
      const xp = s > 0 ? 22.5 : -37.5;
      lat([xp, stopY, zBin], [xp + 15, stopY + 27, zTop], { pos: [s > 0 ? 37.5 : -37.5, stopY + 13.5, (zBin + zTop) / 2], dir: [-s, 0, 0], d: 1.6, L: 35, label: 'afwerknagel + lijm (stoplat)' });
    }
  }
  const xl = xi - 15;
  const tussen = post ? [[-xl, -37.5], [37.5, xl]] : [[-xl, xl]];
  for (const [xa, xc] of tussen) {
    lat([xa, stopY, zTop - 15], [xc, stopY + 27, zTop], { pos: [(xa + xc) / 2, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (onderdorpel) lat([xa, stopY, zBin], [xc, stopY + 27, zBin + 15], { pos: [(xa + xc) / 2, stopY + 13.5, zBin + 15], dir: [0, 0, -1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
  }
  b.lijm += stops.length;
  // karmskruv achter de stoplat: 3 per stijl + 2 in de bovendorpel (na het stellen met wiggen)
  const hoog = Hk > 1200 ? [0.12, 0.5, 0.88] : [0.25, 0.75];
  for (const s of [1, -1]) for (const f of hoog) b.gat({ pos: [s * (xi - 15), stopY + 13.5, z0 + f * Hk], dir: [s, 0, 0], d: 5, L: 15 + 45 + 60, label: 'karmskruv 5 × 100 (achter de stoplat, in de muurstijl)' });
  for (const x of [-xi / 2, xi / 2]) b.gat({ pos: [x, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 5, L: 15 + 45 + 60, label: 'karmskruv 5 × 100' });
  b.artikel('karmskruv', 2 * hoog.length + 2, 'kozijn stellen en vastzetten');
  b.eind();

  // foderlijsten 12 × 56 aan beide kanten, verstek op de hoeken, 5 mm terug van de binnenkant karm
  if (foder) {
    for (const kant of [-1, 1]) {
      const y0 = kant < 0 ? -D / 2 - 12 : D / 2, xa = xi - 5, xb = xa + 56, zt = zTop + 5, zb = zt + 56;
      for (const s of [1, -1]) {
        const X = (x) => s * x;
        const zv = onderdorpel && kant < 0 ? z0 + onderdorpel.h : z0;   // buiten: foder staat op de dorpel
        b.deel({ naam: 'Foderlijst', doorsnede: '12x56', groepen: ['snickeri'], poly: [[X(xa), y0, zv], [X(xb), y0, zv], [X(xb), y0, zb], [X(xa), y0, zt]], n: [0, 1, 0], as: [0, 0, 1], lengte: zb - zv, hoekA: 0, hoekB: 45, opmerking: 'boven 45° verstek' });
        b.gat({ pos: [X(xa + 10), y0 + (kant < 0 ? 0 : 12), (zv + zt) / 2], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      }
      b.deel({ naam: 'Foderlijst boven', doorsnede: '12x56', groepen: ['snickeri'], poly: [[-xa, y0, zt], [xa, y0, zt], [xb, y0, zb], [-xb, y0, zb]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * xb, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45° verstek' });
      b.gat({ pos: [0, y0 + (kant < 0 ? 0 : 12), zt + 20], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      b.lijmLijn([xa, y0, zt], [xb, y0, zb]); b.lijmLijn([-xa, y0, zt], [-xb, y0, zb]);
    }
    b.artikel('dyckert', 1, 'foderlijsten en stoplatten');
  }
  return { xi, zBin, zTop };
}

/** Muur rond de opening (alleen zichtbaar, niet in de lijsten). */
function muur(b, { B, H, D, z0 = 0, opening }) {
  const [ob, oz0, oz1] = opening, w = 350, hTot = Math.max(oz1 + 350, 2400);
  const blok = (x0, x1, za, zc) => b.bekleding({ naam: 'Muur (ter oriëntatie)', poly: [[x0, -D / 2, za], [x1, -D / 2, za], [x1, -D / 2, zc], [x0, -D / 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: D, kleur: MUUR, kg: 0 });
  blok(-ob / 2 - w, -ob / 2, z0, hTot); blok(ob / 2, ob / 2 + w, z0, hTot);
  blok(-ob / 2, ob / 2, oz1, hTot);
  if (oz0 > z0 + 1) blok(-ob / 2, ob / 2, z0, oz0);
  void B; void H;
}

/** Stijl-en-regeldeur (deurblad) tussen x0..x1, z0..z1, voorkant op y0, 45 dik. */
function deurblad(b, { x0, x1, z0, z1, y0, glas, buiten }) {
  b.begin('Deurblad', 'stijl-en-regeldeur 45 mm: deuvels + lijm, vullingen tussen latten');
  const xs0 = x0 + 95, xs1 = x1 - 95;                       // binnenkant stijlen
  for (const [a, c] of [[x0, xs0], [xs1, x1]]) b.blok({ naam: 'Deurstijl', doorsnede: '45x95', groepen: ['snickeri'], min: [a, y0, z0], max: [c, y0 + 45, z1] });
  const zOnder = [z0, z0 + 145], zMid = [Math.max(z0 + 600, 1000 - (buiten ? 0 : 0) - 60), 0]; zMid[1] = zMid[0] + 120;
  const zBoven = [z1 - 95, z1];
  for (const [naam, [za, zc], m] of [['Onderregel', zOnder, '45x145'], ['Middenregel', zMid, '45x120'], ['Bovenregel', zBoven, '45x95']]) {
    b.blok({ naam, doorsnede: m, groepen: ['snickeri'], min: [xs0, y0, za], max: [xs1, y0 + 45, zc] });
    // 2 blinde deuvels Ø10 per uiteinde (50 in de regel, 40 in de stijl)
    for (const [xe, dir] of [[xs0 + 50, -1], [xs1 - 50, 1]]) for (const f of [0.3, 0.7]) b.gat({ pos: [xe, y0 + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 90, label: 'deuvel Ø10 × 90 + lijm' });
    b.lijm += 2;
  }
  b.artikel('houtdeuvel', 12, 'deurblad');
  // vullingen: verlijmde planken 15 × 95 (staand) in het midden, latten 15 × 27 aan beide kanten
  for (const [za, zc, isGlas] of [[zOnder[1], zMid[0], false], [zMid[1], zBoven[0], glas]]) {
    if (isGlas) {
      b.bekleding({ naam: 'Glas 4 mm', poly: [[xs0, y0 + 20.5, za], [xs1, y0 + 20.5, za], [xs1, y0 + 20.5, zc], [xs0, y0 + 20.5, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 4, kleur: '#a9cfe0', kg: ((xs1 - xs0) * (zc - za) * 4 * 2.5) / 1e6 });
      b.artikel(buiten ? 'isolerglas' : 'enkelglas', Math.ceil(((xs1 - xs0) * (zc - za)) / 1e5) / 10, 'glas in het bovenvak');
    } else {
      for (const q of verdeling(xs0, xs1, 95, 0, 'vol')) b.blok({ naam: 'Vullingplank', doorsnede: '15x95', groepen: ['planhyvlat'], verlijmd: true, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, y0 + 15, za], max: [q.a1, y0 + 30, zc], opmerking: 'verlijmd paneel, zwevend tussen de latten (niet vastlijmen: hout werkt)' });
    }
    for (const yl of [y0, y0 + 30]) {
      const L = (naam, min, max, gat) => { b.blok({ naam, doorsnede: '15x27', groepen: ['planhyvlat'], min, max }); b.gat(gat); };
      L('Vullinglat', [xs0, yl, za], [xs0 + 27, yl + 15, zc], { pos: [xs0 + 27, yl + 7.5, (za + zc) / 2], dir: [-1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs1 - 27, yl, za], [xs1, yl + 15, zc], { pos: [xs1 - 27, yl + 7.5, (za + zc) / 2], dir: [1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs0 + 27, yl, za], [xs1 - 27, yl + 15, za + 27], { pos: [(xs0 + xs1) / 2, yl + 7.5, za + 27], dir: [0, 0, -1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
      L('Vullinglat', [xs0 + 27, yl, zc - 27], [xs1 - 27, yl + 15, zc], { pos: [(xs0 + xs1) / 2, yl + 7.5, zc - 27], dir: [0, 0, 1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
    }
    b.lijm += 4;
  }
  b.eind();
  return { zMid };
}

const modulOpties = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map((m) => ({ waarde: String(m), label: `M${m} (${m * 100} mm)` }));
const muurOpties = (lijst) => lijst.map(([d, t]) => ({ waarde: String(d), label: `${d} mm – ${t}` }));

function deurOntwerp({ id, naam, sv, buiten }) {
  return {
    id, naam, sv, categorie: 'Deuren & ramen', buiten,
    beschrijving: buiten
      ? 'Buitendeur met kozijn voor schuur, berging of tuinhuis: stijl-en-regeldeur, tröskel met afschot, tochtstrip en regenlat. Draait naar buiten, zoals in Zweden gebruikelijk.'
      : 'Binnendeur met kozijn in Zweedse modulmaten: kozijn van kwastarm grenen, stijl-en-regeldeur met massieve vullingen (of glas), foderlijsten aan beide kanten.',
    parameters: [
      { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '10' : '9', opties: modulOpties(7, 10), hint: 'muuropening; M9 = 900 mm' },
      { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '21', opties: modulOpties(20, 21) },
      { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '145' : '95', opties: muurOpties(buiten ? [[145, 'houtskeletwand 120 + gips/panel'], [170, 'houtskeletwand 145 + gips/panel']] : [[95, 'regelwand 70 + 2 × gips'], [120, 'regelwand 95 + 2 × gips'], [145, 'regelwand 120 + 2 × gips']]) },
      { id: 'glas', label: 'Glas in het bovenvak', groep: 'Uitvoering', type: 'vink', standaard: false },
      { id: 'draairichting', label: 'Scharnierkant', groep: 'Uitvoering', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links (gezien van de draaikant)' }, { waarde: 'rechts', label: 'rechts' }] },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: buiten ? 'lack' : 'lack' },
    ],
    groepen: GROEPEN,
    bevMat: () => 'forzinkad',
    bouw(p, b) {
      const B = +p.modulB * 100 - 10, Hk = +p.modulH * 100 - 10, D = +p.muur;
      const tr = buiten ? { naam: 'Tröskel', h: 30, afschot: 8 } : null;
      const stopY = -D / 2 + 45;                         // deurblad gelijk met de voorkant van de karm
      muur(b, { D, opening: [B + 10, 0, Hk + 10] });
      const { xi, zBin, zTop } = karm(b, { B, Hk, D, onderdorpel: tr, stopY });
      const x0 = -xi + 3, x1 = xi - 3, z0 = (buiten ? zBin + 5 : 10), z1 = zTop - 3;
      const { zMid } = deurblad(b, { x0, x1, z0, z1, y0: -D / 2, glas: p.glas, buiten });
      // beslag: 3 scharnieren aan de scharnierkant, slot + kruk op ± 1000 mm aan de andere kant
      const sk = p.draairichting === 'rechts' ? 1 : -1;
      // scharnieren op de scharnierkant van het blad (in de kier met de karm): 200 mm van boven en onder + midden
      for (const z of [z1 - 200, (z0 + z1) / 2 + 100, z0 + 200]) b.beslag({ id: 'dorrgangjarn', pos: [sk > 0 ? x1 : x0, -D / 2 + 22.5, z], n: [sk, 0, 0], as: [0, 0, 1], maat: [100, 30, 3], label: 'deurscharnier', toelichting: 'scharnieren 200 mm van boven en onder + midden' });
      const zk = (zMid[0] + zMid[1]) / 2, xk = -sk * (x1 - 60);
      b.gat({ pos: [xk, -D / 2, zk], dir: [0, 1, 0], d: 20, L: 45, label: 'gat Ø20 voor de krukstift (låshus inkrozen)' });
      b.beslag({ id: buiten ? 'ytterlas' : 'innerlas', pos: [xk + sk * 12, -D / 2, zk], n: [0, -1, 0], as: [0, 0, 1], maat: [200, 45, 55], label: 'slot + kruk (langschild)', toelichting: 'slot en kruk op ± 1000 mm' });
      if (buiten) {
        // regenlat onderaan de buitenkant van het blad, tochtstrip rondom in de stoplat
        b.blok({ naam: 'Regenlat', doorsnede: '21x43', groepen: ['planhyvlat'], min: [x0 + 20, -D / 2 - 21, z0 + 8], max: [x1 - 20, -D / 2, z0 + 51], afschuin: { richting: [0, -1, 1], maat: 12 }, opmerking: 'bovenkant schuin afgeschaafd, onderkant waterhol' });
        b.gat({ pos: [0, -D / 2 - 21, z0 + 30], dir: [0, 1, 0], d: 1.6, L: 21 + 25, label: 'RVS-schroef 3,5 × 45 + lijm (regenlat)' });
        b.artikel('tatningslist', Math.ceil((2 * Hk + B) / 6000), 'tochtstrip in de sponning van de stoplat');
        b.melding('info', 'Buitendeuren draaien in Zweden naar buiten: het blad zit aan de buitenkant van het kozijn, de stoplat erachter. Schilder alle kanten (ook boven- en onderkant blad).');
      }
      b.buiging({ naam: 'Middenregel (iemand leunt tegen de deur)', L: x1 - x0 - 190, t: 45, w: 120, n: 1, P: 500 });
      b.maat('voor', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'onder', 0);
      b.maat('voor', [-xi, 0, Hk], [xi, 0, Hk], 'h', 'boven', 0);
      b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, Hk], 'v', 'links', 0);
      b.maat('voor', [xi, 0, z0], [xi, 0, z1], 'v', 'rechts', 0);
      b.maat('zij', [0, -D / 2, Hk], [0, D / 2, Hk], 'h', 'boven', 0);
      b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm`);
      b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm (karmyttermått), ${D} mm diep`);
      b.infoRegel('Dagmaat', `${Math.round(2 * xi)} × ${Math.round(zTop - zBin)} mm`);
      b.infoRegel('Deurblad', `${Math.round(x1 - x0)} × ${Math.round(z1 - z0)} × 45 mm${buiten ? ', draait naar buiten' : ''}`);
      b.stap('Zaag de karmdelen en het deurblad (zaaglijst). Boor de deuvelgaten met een deuvelmal; lijm en klem het deurblad, controleer haaksheid (diagonalen).');
      b.stap('Vullingen: verlijm de planken tot een paneel, schuur, en zet ze zwevend tussen de latten (latten lijmen en nagelen aan stijlen/regels, niet aan het paneel).');
      b.stap(`Karm: lijm en schroef de dorpel${buiten ? 's' : ''} tussen de stijlen. Zet het kozijn in de opening, stel waterpas en te lood met wiggen (5 mm rondom) en zet vast met karmskruv achter de stoplat.`);
      b.stap('Hang het blad aan 3 scharnieren (2 mm speling rondom, 10 mm onder' + (buiten ? ' – boven de tröskel 5 mm' : '') + '). Frees het slot in en monteer de kruk.');
      b.stap('Lijm en nagel de stoplatten tegen het gesloten blad' + (buiten ? ', leg de tochtstrip in' : '') + '. Werk af met foderlijsten (verstek) aan beide kanten.');
    },
  };
}

export const binnendeur = deurOntwerp({ id: 'binnendeur', naam: 'Binnendeur met kozijn', sv: 'Innerdörr med karm', buiten: false });
export const buitendeur = deurOntwerp({ id: 'buitendeur', naam: 'Buitendeur met kozijn (schuur/berging)', sv: 'Ytterdörr med karm', buiten: true });

export const raam = {
  id: 'raam', naam: 'Raam met kozijn', sv: 'Fönster med karm', categorie: 'Deuren & ramen', buiten: true,
  beschrijving: 'Raamkozijn in Zweedse modulmaten met één of twee draairamen (naar buiten draaiend), 2-glas tussen glaslatten, schuine onderdorpel met waterslag. Voor tuinhuis, berging of schuur.',
  parameters: [
    { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'borstwering', label: 'Onderkant opening', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1500, stap: 10, standaard: 900, hint: 'hoogte vanaf de vloer' },
    { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: '145', opties: muurOpties([[120, 'regelwand 95 + panel'], [145, 'houtskeletwand 120 + panel'], [170, 'houtskeletwand 145 + panel']]) },
    { id: 'vakken', label: 'Vakken', groep: 'Uitvoering', type: 'keuze', standaard: 'auto', opties: [{ waarde: 'auto', label: 'automatisch (2 vanaf 1200 breed)' }, { waarde: '1', label: '1 draairaam' }, { waarde: '2', label: '2 draairamen met middenpost' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'lack' },
  ],
  groepen: GROEPEN,
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = +p.modulB * 100 - 10, Hk = +p.modulH * 100 - 10, D = +p.muur, z0 = p.borstwering;
    let n = p.vakken === 'auto' ? (B >= 1190 ? 2 : 1) : +p.vakken;
    if (n === 2 && B < 990) { b.aangepast(`Bij M${p.modulB} is een raam met twee vakken te smal (ramen < 400 mm): 1 vak gebruikt.`); n = 1; }
    const stopY = -D / 2 + 45;
    muur(b, { D, opening: [B + 10, z0 - 5, z0 + Hk + 5] });
    const { xi, zBin, zTop } = karm(b, { B, Hk, D, z0, onderdorpel: { naam: 'Onderdorpel', h: 45, afschot: 20 }, stopY, post: n === 2 });
    // waterslag onder de onderdorpel naar buiten, 30 mm overstek met druipkant
    b.bekleding({ naam: 'Waterslag (fönsterbleck)', poly: [[-B / 2 - 20, -D / 2 - 40, z0 - 2], [B / 2 + 20, -D / 2 - 40, z0 - 2], [B / 2 + 20, -D / 2 + 30, z0 + 23], [-B / 2 - 20, -D / 2 + 30, z0 + 23]], n: [0, -0.34, 0.94], as: [1, 0, 0], t: 1, kleur: '#4d4d4d', kg: 1 });
    b.artikel('fonsterbleck', Math.ceil((B + 40) / 100) / 10, 'waterslag op maat gezet, met druipkant');
    const vakken = n === 2 ? [[-xi, -22.5], [22.5, xi]] : [[-xi, xi]];
    let glasM2 = 0;
    for (const [xa, xc] of vakken) {
      b.begin('Draairaam', 'stijlen en regels 45 × 70 met deuvels + lijm, 2-glas tussen glaslatten 12 × 44');
      const x0 = xa + 3, x1 = xc - 3, za = zBin + 3, zc = zTop - 3, y0 = -D / 2;
      if (x1 - x0 < 300 || zc - za < 300) { b.melding('fout', 'Raamvak te klein.'); b.afgebroken = true; b.eind(); return; }
      for (const [a, c] of [[x0, x0 + 70], [x1 - 70, x1]]) b.blok({ naam: 'Raamstijl', doorsnede: '45x70', groepen: ['snickeri'], min: [a, y0, za], max: [c, y0 + 45, zc] });
      for (const [naam, zr0] of [['Raamregel onder', za], ['Raamregel boven', zc - 70]]) {
        b.blok({ naam, doorsnede: '45x70', groepen: ['snickeri'], min: [x0 + 70, y0, zr0], max: [x1 - 70, y0 + 45, zr0 + 70] });
        for (const [xe, dir] of [[x0 + 70 + 40, -1], [x1 - 70 - 40, 1]]) b.gat({ pos: [xe, y0 + 22.5, zr0 + 35], dir: [dir, 0, 0], d: 10, L: 80, label: 'deuvel Ø10 × 80 + lijm' });
        b.lijm += 2;
      }
      const gx0 = x0 + 70, gx1 = x1 - 70, gz0 = za + 70, gz1 = zc - 70;
      b.bekleding({ naam: 'Isolatieglas 4-12-4', poly: [[gx0, y0 + 12.5, gz0], [gx1, y0 + 12.5, gz0], [gx1, y0 + 12.5, gz1], [gx0, y0 + 12.5, gz1]], n: [0, 1, 0], as: [1, 0, 0], t: 20, kleur: '#a9cfe0', kg: ((gx1 - gx0) * (gz1 - gz0) * 8 * 2.5) / 1e6 });
      glasM2 += ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
      for (const yl of [y0, y0 + 33]) {
        const L = (min, max, gat) => { b.blok({ naam: 'Glaslat', doorsnede: '12x44', groepen: ['snickeri'], min, max }); b.gat(gat); };
        L([gx0, yl, gz0], [gx0 + 44, yl + 12, gz1], { pos: [gx0 + 44, yl + 6, (gz0 + gz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
        L([gx1 - 44, yl, gz0], [gx1, yl + 12, gz1], { pos: [gx1 - 44, yl + 6, (gz0 + gz1) / 2], dir: [1, 0, 0], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
        L([gx0 + 44, yl, gz0], [gx1 - 44, yl + 12, gz0 + 44], { pos: [(gx0 + gx1) / 2, yl + 6, gz0 + 44], dir: [0, 0, -1], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
        L([gx0 + 44, yl, gz1 - 44], [gx1 - 44, yl + 12, gz1], { pos: [(gx0 + gx1) / 2, yl + 6, gz1 - 44], dir: [0, 0, 1], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
      }
      // beslag: scharnieren aan de buitenzijde van het vak, sluiting aan de andere kant, stormhaak onder
      const sh = xa < -1 ? -1 : 1, xe = sh < 0 ? x0 : x1, xo = sh < 0 ? x1 - 35 : x0 + 35;
      for (const z of [za + 150, zc - 150]) b.beslag({ id: 'fonstergangjarn', aantal: 0.5, pos: [xe, y0 + 22.5, z], n: [sh, 0, 0], as: [0, 0, 1], maat: [80, 25, 3], label: 'raamscharnier', toelichting: '1 paar per raam' });
      b.beslag({ id: 'spanjolett', pos: [xo, y0 + 45, (za + zc) / 2], n: [0, 1, 0], as: [0, 0, 1], maat: [140, 30, 25], label: 'raamsluiting', toelichting: 'per raam' });
      b.beslag({ id: 'stormhake', pos: [(x0 + x1) / 2, y0 + 45, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [200, 15, 12], label: 'stormhaak', toelichting: 'per raam' });
      b.eind();
      b.buiging({ naam: 'Raamregel', L: x1 - x0 - 140, t: 70, w: 45, n: 1, P: 200 });
    }
    b.artikel('isolerglas', Math.ceil(glasM2 * 10) / 10, `${n} ruit(en) op maat`);
    b.artikel('houtdeuvel', 4 * n + (n === 2 ? 4 : 0), 'ramen en middenpost');
    b.melding('info', 'Ramen draaien in Zweden naar buiten. Dicht de kier tussen kozijn en muur af met compriband/fogskum en kit, buiten dampopen, binnen dampdicht.');
    b.maat('voor', [-B / 2, 0, z0], [B / 2, 0, z0], 'h', 'onder', 0);
    b.maat('voor', [-B / 2, 0, z0], [-B / 2, 0, z0 + Hk], 'v', 'links', 0);
    b.maat('voor', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'rechts', 0);
    b.maat('zij', [0, -D / 2, z0 + Hk], [0, D / 2, z0 + Hk], 'h', 'boven', 0);
    b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm, onderkant op ${z0} mm`);
    b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm, ${D} mm diep`);
    b.infoRegel('Glas', `${n}× 2-glas 4-12-4, samen ${glasM2.toFixed(2).replace('.', ',')} m²`);
    b.stap('Zaag karm en raamhout (zaaglijst). Onderdorpel: bovenkant voor afschuinen (afschot naar buiten) en een waterhol in de onderkant frezen.');
    b.stap('Lijm en deuvel de ramen; laat de lijm drogen en controleer haaksheid. Schilder alles vóór het glas (ook de sponningen).');
    b.stap('Zet het kozijn in de opening, stel met wiggen (5 mm rondom), schroef vast achter de stoplatten en dicht de kier af (compriband).');
    b.stap('Waterslag onder de onderdorpel schuiven en vastzetten; foderlijsten binnen en buiten.');
    b.stap('Glas plaatsen op glasblokjes, met kit tussen glas en glaslatten; latten nagelen. Ramen hangen, sluiting en stormhaak monteren.');
  },
};

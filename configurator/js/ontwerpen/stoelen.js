// Stoelen: eenvoudige stoel (onderstel als een kruk met zarge en hoekklossen + schuine rug) en een
// loungestoel in Adirondack-stijl (zelfde constructie als de tuinbank, één zitplaats, brede armen).
import { maakTafel } from './tafel.js';
import { bankParameters, bankGroepen, bouwBank } from './bank.js';
import { rad, norm } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';

const zit = { P: 1000, naam: 'persoon 100 kg' };

/** Schuine rug op een kruk-onderstel: rugstijlen aan de buitenkant van de achterpoten (van binnenuit
 *  vastgeschroefd), rugplanken van achteren door de rugstijlen. */
function stoelRug(p, b, { xo, yo, py, px, hp, H, buiten }) {
  const beta = rad(p.rughoek - 90), tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
  const stijl = '45x70', ts = 45, ws = 70, wh = ws / cb;
  const rp = buiten ? '22x95' : '21x95', { t: tr, w: wr } = parseMaat(rp), sp = 10;
  // rugstijl eindigt gelijk met de onderkant van de zarge (geen stomp onder de zitting)
  const wzS = parseMaat(p.zarge ?? '21x69').w, zStijl = Math.max(60, hp - wzS), zc = (zStijl + hp) / 2;
  const yC = yo - py / 2;
  const voorvlak = (z) => yC - wh / 2 + (z - zc) * tb;       // y van het voorvlak van de rugstijl
  const nr = Math.max(2, Math.floor((p.rughoogte - 60 + sp) / (wr + sp)));
  const sStart = 60 / cb;
  const rugTop = H + (sStart + nr * (wr + sp) - sp) * cb;
  const XR = xo + ts;                                          // buitenkant rugstijlen
  for (const s of [1, -1]) {
    b.begin('Zijkant met rugstijl', 'achterpoot + schuine rugstijl, van binnenuit geschroefd en gelijmd');
    const xs = s > 0 ? xo : -xo - ts;
    const poly = [[xs, voorvlak(zStijl), zStijl], [xs, voorvlak(zStijl) + wh, zStijl], [xs, voorvlak(rugTop) + ws * cb, rugTop - ws * sb], [xs, voorvlak(rugTop), rugTop]];
    b.deel({ naam: 'Rugstijl', doorsnede: stijl, poly, n: [1, 0, 0], as: norm([0, tb, 1]), lengte: (rugTop - zStijl) / cb, hoekA: +(p.rughoek - 90).toFixed(1), hoekB: 0, opmerking: 'onderkant schuin (horizontaal in het werk), bovenkant haaks; aan de buitenkant van de achterpoot' });
    // 2 schroeven van binnenuit door de achterpoot in de rugstijl (+ lijm)
    for (const z of [zStijl + 18, hp - 18]) {
      const y0 = Math.max(voorvlak(z), yo - py) + 10, y1 = Math.min(voorvlak(z) + wh, yo) - 10;
      b.schroef({ pos: [s * (xo - px), (y0 + y1) / 2, z], dir: [s, 0, 0], door: px, ontvang: ts, inslag: 35, type: 'konstruktionsskruv5', label: 'achterpoot–rugstijl (van binnenuit + lijm)' });
    }
    b.lijmen(1);
    b.eind();
  }
  const d = [0, sb, cb], nV = [0, -cb, sb];
  for (let i = 0; i < nr; i++) {
    const sa = sStart + i * (wr + sp), se = sa + wr;
    const P = (s2, x) => [x, voorvlak(H) + s2 * d[1] + nV[1] * tr, H + s2 * d[2] + nV[2] * tr];
    b.deel({ naam: 'Rugplank', zicht: 'voor', doorsnede: rp, poly: [P(sa, -XR), P(sa, XR), P(se, XR), P(se, -XR)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], lengte: 2 * XR });
    const sm = (sa + se) / 2;
    for (const s of [1, -1]) for (const f of [-0.22, 0.22]) {
      const ss = sm + f * wr;
      const voor = [s * (xo + ts / 2), voorvlak(H) + ss * d[1] + nV[1] * tr, H + ss * d[2] + nV[2] * tr];
      b.schroef({ pos: voor.map((v, k) => v - nV[k] * (tr + ws)), dir: nV, door: ws, ontvang: tr, inslag: Math.max(9, tr - 6), type: 'konstruktionsskruv5', label: 'rugstijl–rugplank (van achteren)' });
    }
  }
  b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * (xo + ts / 2), t: tr, w: wr, n: 2, P: 400 });
  b.kantel({ naam: 'achterover leunen (20 kg horizontaal tegen de rug, met persoon van 80 kg)', P: 200, armLast: rugTop, armGewicht: Math.max(1, yo), extraKg: 80, advies: 'Kleinere rughoek of lagere rug.' });
  b.maat('zij', [0, yo + 200, 0], [0, yo + 200, rugTop], 'v', 'rechts', 0);
  b.tekst('zij', [0, voorvlak(H) + 60, H + 90], `${p.rughoek}°`);
  b.infoRegel('Rug', `${nr} planken ${rp.replace('x', ' × ')}, ${p.rughoek}° t.o.v. de zitting, bovenkant ${Math.round(rugTop)} mm`);
  b.stap('Zaag de rugstijlen: onderkant onder de rughoek (wordt horizontaal), bovenkant haaks. Lijm en schroef ze van binnenuit tegen de buitenkant van de achterpoten (3 schroeven, voorboren).');
  b.stap('Schroef de rugplanken van achteren door de rugstijlen vast, van onder naar boven, met afstandhouders van 10 mm.');
}

export const stoel = maakTafel({ // #63
  id: 'stoel', naam: 'Stoel', sv: 'Stol', categorie: 'Keuken & eetkamer', zitten: true, geenDeuvels: true, zijOverstek0: true, maxOverstek: 40,
  overstekLabel: 'Overstek zitting (voor/achter)',
  beschrijving: 'Eenvoudige eetkamerstoel: onderstel als een kruk (zarge met hoekklossen, niets zichtbaar), verlijmde zitting en een schuine rug op aparte rugstijlen.',
  std: { lengte: 440, breedte: 420, hoogte: 450, overstek: 15, poot: '45x45', zarge: '21x69', bladType: 'verlijmd', bladDoorsnede: '21x95', bladRichting: 'lengte' },
  bereik: { lengte: [380, 560], breedte: [360, 500], hoogte: [400, 480] }, last: zit,
  extraParameters: [
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 95, max: 115, stap: 1, standaard: 103, hint: 'hoek tussen zitting en rug' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 500, stap: 10, standaard: 380, hint: 'langs de rug, vanaf de zitting' },
  ],
  na: stoelRug,
});

const lounge = bankParameters({ lengte: 720, zithoogte: 340, zitdiepte: 540, rughoek: 112, rughoogte: 560, armleuning: true, zitplank: '28x120', armplank: '28x145' })
  .map((x) => (x.id === 'lengte' ? { ...x, label: 'Breedte', min: 620, max: 900, stap: 10 } : x));
export const loungestoel = { // #11
  id: 'loungestoel', naam: 'Loungestoel (Adirondack-stijl)', sv: 'Loungestol / Adirondackstol', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Lage loungestoel voor één persoon met brede armleuningen voor een glas en een schuine rug. Zelfde beproefde constructie als de tuinbank (verticale poten, aparte schuine rugstijl, slotbouten).',
  parameters: lounge, groepen: bankGroepen,
  bouw(p, b) { bouwBank(b, p); b.infoRegel('Stijl', 'Adirondack-achtig: lage zitting, schuine rug, brede armen; zitting horizontaal i.p.v. naar achter aflopend (stabieler en eenvoudiger te bouwen)'); },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [stoel, loungestoel];

// Generieke tafel / kruk / bank zonder rug: vier poten, zarge met pocket holes,
// blad (plaat, losse planken of verlijmd), optioneel onderplank.
// maakTafel(preset) levert een volledig ontwerp-object op.
import { parseMaat } from '../catalogus.js';
import { binnen } from '../controle.js';
import { bladParameters, bladDikte, bouwBlad, opBlad, plankMiddens } from './blad.js';

const MATERIAAL_BUITEN = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['trall', 'tryckimpregnerat'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel'] },
};
const BLAD_BINNEN = [['21x118', 'geschaafd grenen'], ['21x95', 'geschaafd grenen'], ['21x69', 'geschaafd grenen'], ['45x95', 'constructiehout'], ['45x145', 'constructiehout'], ['22x145', 'baspanel (ruw)']];
const BLAD_BUITEN = [['28x145', 'trall'], ['28x120', 'trall'], ['34x145', 'trall'], ['22x95', 'trall'], ['45x95', 'regel'], ['45x145', 'regel']];
const opt = (lijst) => lijst.map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' }));

/**
 * preset: { id, naam, sv, categorie, beschrijving, buiten, marktprijs,
 *   std: {lengte, breedte, hoogte, overstek, bladType, bladDoorsnede, poot, zarge, onderplank, afwerking, bladRichting},
 *   bereik: {lengte:[min,max], breedte:[..], hoogte:[..]}, last: {P, naam}, zitten: bool }
 */
export function maakTafel(preset) {
  const b0 = preset.bereik, s = preset.std, buiten = !!preset.buiten;
  const zarges = buiten ? ['45x70', '45x95', '45x120'] : ['21x43', '21x69', '21x95', '45x70', '45x95', '45x120'];
  const parameters = [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.lengte[0], max: b0.lengte[1], stap: 10, standaard: s.lengte },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.breedte[0], max: b0.breedte[1], stap: 10, standaard: s.breedte },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: b0.hoogte[0], max: b0.hoogte[1], stap: 10, standaard: s.hoogte, hint: preset.hoogteHint },
    { id: 'overstek', label: 'Overstek blad', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 0, max: preset.maxOverstek ?? 100, stap: 5, standaard: s.overstek ?? 20 },
    ...bladParameters({ binnen: !buiten, standaardType: s.bladType ?? (buiten ? 'planken' : 'verlijmd'), standaardDoorsnede: s.bladDoorsnede ?? (buiten ? '28x145' : '21x118'), doorsneden: buiten ? BLAD_BUITEN : BLAD_BINNEN, groep: preset.zitten ? 'Zitting' : 'Blad' })
      .map((x) => (x.id === 'bladRichting' ? { ...x, standaard: s.bladRichting ?? 'lengte' } : x)),
    ...(buiten ? [{ id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL_BUITEN).map(([waarde, m]) => ({ waarde, label: m.label })) }] : []),
    { id: 'poot', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: s.poot ?? '45x45', opties: opt(['45x45', '45x70', '70x70', '95x95']) },
    { id: 'zarge', label: 'Zarge (randregel)', groep: 'Materiaal', type: 'keuze', standaard: s.zarge ?? (buiten ? '45x95' : '21x69'), opties: opt(zarges) },
    { id: 'onderplank', label: preset.onderplankLabel ?? 'Onderplank', groep: 'Opties', type: 'vink', standaard: !!s.onderplank },
    ...(buiten ? [{ id: 'bevMat', label: 'Schroeven', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] }] : []),
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: s.afwerking ?? (buiten ? 'traolja' : 'mobelolja') },
  ];
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten,
    marktprijs: preset.marktprijs, beschrijving: preset.beschrijving, parameters,
    groepen: (p) => (buiten ? MATERIAAL_BUITEN[p.materiaal].groepen : ['planhyvlat', 'konstruktionsvirke', 'panel']),
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwTafel(p, b, preset); },
  };
}

function bouwTafel(p, b, preset) {
  const buiten = !!preset.buiten;
  const { t: tp, w: wp } = parseMaat(p.poot);
  const { t: tz, w: wz } = parseMaat(p.zarge);
  const ov = p.overstek, H = p.hoogte;
  const terug = 5;
  const tt = bladDikte(p);
  const zwaar = tz >= 40;
  // pocket hole: 21 mm → 32 mm schroef, 45 mm → 63 mm schroef
  const pkDoor = zwaar ? 25 : 10, pkInslag = zwaar ? 38 : 22;

  const blad = bouwBlad(b, p, { x0: -p.lengte / 2, x1: p.lengte / 2, y0: -p.breedte / 2, y1: p.breedte / 2, z: H - tt, buiten, naam: preset.zitten ? 'Zitplank' : 'Bladplank', overstek: p.overstek });
  const L = blad.x1 - blad.x0, B = blad.y1 - blad.y0;
  let ovX = ov, ovY = ov;
  if (blad.type === 'planken') {
    const pl = blad.planken, wpl = Math.min(pl[0].a1 - pl[0].a0, pl[pl.length - 1].a1 - pl[pl.length - 1].a0);   // buitenste planken
    const maxOv = Math.max(0, Math.floor(wpl - terug - tz / 2 - 8));
    if (blad.richting === 'breedte' && ov > maxOv) { ovX = maxOv; b.melding('info', `Overstek aan de korte kanten begrensd op ${maxOv} mm, zodat de buitenste plank op de zarge rust.`); }
    if (blad.richting === 'lengte' && ov > maxOv) { ovY = maxOv; b.melding('info', `Overstek aan de lange kanten begrensd op ${maxOv} mm, zodat de buitenste plank op de zarge rust.`); }
  }
  const xo = L / 2 - ovX, yo = B / 2 - ovY;
  const [px, py] = tp === wp ? [tp, tp] : [wp, tp];
  if (xo * 2 < 2 * px + 100 || yo * 2 < 2 * py + 100) {
    b.melding('fout', 'Te klein voor deze poten en overstek: verklein de overstek of kies dunnere poten.');
    b.afgebroken = true; return;
  }
  const hp = H - tt;
  if (hp - wz < 100) { b.melding('fout', 'Te laag voor deze zarge.'); b.afgebroken = true; return; }

  const zW = preset.wielen ? 75 : 0;                   // zwenkwielen Ø50: ± 75 mm bouwhoogte
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xo - px : -xo, y0 = sy > 0 ? yo - py : -yo;
    b.blok({ naam: 'Poot', doorsnede: p.poot, min: [x0, y0, zW], max: [x0 + px, y0 + py, hp] });
    if (zW) {
      const xc = x0 + px / 2, yc = y0 + py / 2, r = Math.min(px, py) / 2 - 2;
      b.bekleding({ naam: 'Zwenkwiel', poly: [[xc - r, yc - r, 0], [xc + r, yc - r, 0], [xc + r, yc + r, 0], [xc - r, yc + r, 0]], n: [0, 0, 1], as: [1, 0, 0], t: zW, kleur: '#2b2b2b' });
    }
  }
  if (zW) {
    b.artikel('hjul', 4, '2 met rem; plaat met 4 schroeven onder de poot');
    b.infoRegel('Wielen', '4 zwenkwielen Ø50 (2 met rem)');
  }

  const lx = 2 * xo - 2 * px, ly = 2 * yo - 2 * py;
  const pocketTekst = (w, metBlad) => `pocket holes binnenzijde: ${w >= 60 ? 2 : 1}× per uiteinde${metBlad ? ' + gaten voor het blad' : ''}`;
  const rad15 = Math.PI / 12;
  const zarge = (z0, maat, naam, metPocketBlad) => {
    const { t, w } = parseMaat(maat);
    const zw = t >= 40, dDoor = zw ? 25 : 10, dIns = zw ? 38 : 22;
    // terugsprong: max 5 mm, maar de regel moet binnen de poot blijven (anders botsen de hoeken)
    const terug = Math.max(0, Math.min(5, Math.min(px, py) - t));
    if (t > Math.min(px, py)) { b.melding('fout', `${naam} (${maat}) is dikker dan de poot – kies een dikkere poot.`); return; }
    for (const s of [1, -1]) {
      const y0 = s > 0 ? yo - terug - t : -yo + terug;
      b.blok({ naam, doorsnede: maat, min: [-lx / 2, y0, z0], max: [lx / 2, y0 + t, z0 + w], opmerking: pocketTekst(w, metPocketBlad) });
      const x0 = s > 0 ? xo - terug - t : -xo + terug;
      b.blok({ naam: naam + ' kort', doorsnede: maat, min: [x0, -ly / 2, z0], max: [x0 + t, ly / 2, z0 + w], opmerking: pocketTekst(w, metPocketBlad) });
      const yIn = s > 0 ? y0 : y0 + t, xIn = s > 0 ? x0 : x0 + t;
      const dz = w >= 60 ? [w * 0.3, w * 0.7] : [w / 2];
      // pocket hole: onder 15° vanaf de binnenkant, komt halverwege de dikte uit de kopse kant de poot in
      // de kop zit dDoor vóór dat uittreepunt, diep in het (verzonken) pocket-gat
      const ca = Math.cos(rad15), sa = Math.sin(rad15);
      for (const e of [1, -1]) for (const zz of dz) {
        const yUit = yIn + s * (t / 2), xUit = xIn + s * (t / 2);
        b.schroef({ pos: [e * (lx / 2 - dDoor * ca), yUit - s * dDoor * sa, z0 + zz], dir: [e * ca, s * sa, 0], door: dDoor, inslag: dIns, ontvang: Math.min(px, py), type: 'snedskruv', label: 'zarge–poot (pocket hole + lijm)' });
        b.schroef({ pos: [xUit - s * dDoor * sa, e * (ly / 2 - dDoor * ca), z0 + zz], dir: [s * sa, e * ca, 0], door: dDoor, inslag: dIns, ontvang: Math.min(px, py), type: 'snedskruv', label: 'zarge–poot (pocket hole + lijm)' });
        b.lijm += 2;
      }
      if (metPocketBlad) {
        const inslagBlad = Math.min(tt - 6, 20);
        const verdeel = (len, n) => Array.from({ length: n }, (_, i) => -len / 2 + (len * (i + 0.5)) / n);
        const perPlank = blad.type === 'planken';
        const xs = perPlank && blad.richting === 'breedte' ? plankMiddens(blad).map((x) => Math.min(Math.max(x, -lx / 2 + 12), lx / 2 - 12)) : verdeel(lx, Math.max(2, Math.round(lx / 200)));
        for (const x of xs) {
          const [a1, a2] = opBlad(blad, x, y0 + t / 2, 6);
          b.schroef({ pos: [a1, a2, z0 + w - 15], dir: [0, 0, 1], door: 15, inslag: inslagBlad, ontvang: tt, type: 'snedskruv', label: 'zarge–blad (pocket hole)' });
        }
        const ys = perPlank && blad.richting === 'lengte' ? plankMiddens(blad).map((y) => Math.min(Math.max(y, -ly / 2 + 12), ly / 2 - 12)) : verdeel(ly, Math.max(1, Math.round(ly / 250)));
        for (const y of ys) {
          const [a1, a2] = opBlad(blad, x0 + t / 2, y, 6);
          b.schroef({ pos: [a1, a2, z0 + w - 15], dir: [0, 0, 1], door: 15, inslag: inslagBlad, ontvang: tt, type: 'snedskruv', label: 'zarge–blad (pocket hole)' });
        }
      }
    }
  };
  zarge(hp - wz, p.zarge, 'Zarge', true);
  void pkDoor; void pkInslag;
  // bladplanken die niet over de zarge vallen maar op een poot liggen: vastzetten in de poot
  // (verbergSchroeven maakt daar een klos naast de poot van, zodat er geen schroefkop in het blad komt)
  if (blad.type === 'planken') {
    const delen = b.delen, poten = delen.filter((d) => d.naam === 'Poot');
    for (const q of blad.planken) {
      const plank = delen.find((d) => /plank/i.test(d.naam) && binnen(d, blad.richting === 'lengte' ? [0, (q.a0 + q.a1) / 2, H - tt / 2] : [(q.a0 + q.a1) / 2, 0, H - tt / 2]));
      if (!plank || b.bevestiging.some((f) => f.pos && binnen(plank, f.pos.map((v, i) => v + f.dir[i] * (f.L - 2))))) continue;
      for (const poot of poten) {
        const c = poot.oorsprong, pm = [0, 1].map((i) => (Math.min(...[...poot.onder, ...poot.boven].map((v) => v[i])) + Math.max(...[...poot.onder, ...poot.boven].map((v) => v[i]))) / 2);
        const pt = blad.richting === 'lengte' ? [pm[0], Math.min(Math.max(pm[1], q.a0 + 12), q.a1 - 12)] : [Math.min(Math.max(pm[0], q.a0 + 12), q.a1 - 12), pm[1]];
        void c;
        if (binnen(poot, [pt[0], pt[1], hp - 5])) b.schroef({ pos: [pt[0], pt[1], H], dir: [0, 0, -1], door: tt, ontvang: 100, inslag: 40, type: 'konstruktionsskruv5', label: 'bladplank–poot' });
      }
    }
  }

  // ---- onderplank ----
  if (p.onderplank) onderplank();
  function onderplank() {
    const regel = zwaar ? '45x45' : '21x43';
    const { w: wr } = parseMaat(regel);
    const lat = buiten ? '28x120' : zwaar ? '22x145' : '21x95';
    const { t: ts, w: ws } = parseMaat(lat);
    const zr = Math.min(preset.onderplankHoogte ?? 120, hp * 0.25);
    if (zr + wr + ts > hp - wz - 40) { b.melding('let op', 'Geen ruimte voor een onderplank onder de zarge (te laag) – weggelaten.'); return; }
    zarge(zr, regel, 'Onderregel', false);
    const zTop = zr + wr;
    const binnenX = 2 * xo - 2 * px;
    const g = buiten ? 8 : 5;                                  // spleet tussen de latten
    const n = binnenX >= 60 ? Math.ceil((binnenX + g) / (ws + g) - 1e-6) : 0;   // onderplank helemaal vol
    if (n < 1) b.melding('let op', 'Geen ruimte voor een onderplank tussen de poten – weggelaten.');
    const wl = Math.min(ws, (binnenX - (n - 1) * g) / n);         // latten zo nodig op breedte rippen
    const sp = n > 1 ? (binnenX - n * wl) / (n - 1) : 0;
    const ly2 = 2 * yo - 2 * terug;
    const groepenLat = buiten ? ['trall', 'tryckimpregnerat', 'panel'] : undefined;
    for (let i = 0; i < n; i++) {
      const x0 = -binnenX / 2 + i * (wl + sp) + (n === 1 ? (binnenX - wl) / 2 : 0);
      b.blok({ naam: 'Onderplank lat', doorsnede: lat, groepen: groepenLat, rip: wl < ws - 0.01 ? wl : undefined, ripSneden: 1, min: [x0, -ly2 / 2, zTop], max: [x0 + wl, ly2 / 2, zTop + ts] });
      for (const s2 of [1, -1]) b.schroef({ vanAchter: true, pos: [x0 + wl / 2, s2 * (ly2 / 2 - parseMaat(regel).t / 2), zTop + ts], dir: [0, 0, -1], door: ts, ontvang: wr, type: buiten ? 'trallskruv' : 'traskruv', label: 'onderplank–onderregel' });
    }
    if (n > 1 && sp > 40) b.melding('info', `Ruimte tussen onderplank-latten is ${Math.round(sp)} mm.`);
    if (n >= 1) b.buiging({ naam: 'Onderplank-lat', L: ly, t: ts, w: wl, n: 1, P: 300 });
  }

  // ---- sterkte ----
  const last = preset.last ?? { P: 500, naam: 'zittend kind / zware pot' };
  // losse planken dragen in hun eigen richting; verlijmd blad/plaat rust op alle vier de zarges → kortste overspanning
  const spanBlad = blad.type === 'planken' ? (blad.richting === 'lengte' ? 2 * xo : 2 * yo) : Math.min(2 * xo, 2 * yo);
  b.buiging({ naam: `${blad.type === 'planken' ? (preset.zitten ? 'Zitplank' : 'Bladplank') : preset.zitten ? 'Zitting' : 'Blad'} (${last.naam})`, L: spanBlad, t: tt, w: blad.wSterkte ?? 300, n: blad.type === 'planken' ? 2 : 1, P: last.P });
  b.buiging({ naam: `Zarge lang (${last.naam})`, L: lx, t: wz, w: tz, n: 2, P: last.P });
  // zwaartepunt van iemand die op het uiteinde zit ligt ± 150 mm binnen de rand
  if (preset.zitten) (b.kantel ??= []).push({ naam: 'op het uiteinde zitten', P: 1000, armLast: Math.max(0, L / 2 - 150 - xo), armGewicht: xo, advies: 'Kleinere overstek aan de korte kanten.' });

  // ---- maten ----
  b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-xo, 0, 0], [xo, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
  b.maat('voor', [-L / 2, 0, hp - wz], [-L / 2, 0, hp], 'v', 'links', 1);
  b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
  b.maat('zij', [0, -yo, 0], [0, yo, 0], 'h', 'onder', 0);
  b.maat('boven', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'links', 0);

  b.infoRegel('Buitenmaat (L × B × H)', `${Math.round(L)} × ${Math.round(B)} × ${H} mm`);
  if (preset.info) for (const [k, v] of preset.info(p, L, B)) b.infoRegel(k, v);

  b.stap('Zaag poten, zarge en (indien gekozen) onderregels en latten volgens de zaaglijst. Schuur alles vóór montage (K120).');
  b.stap(`Boor met de pocket-hole mal (instelling ${zwaar ? '38 mm, schroeven 63 mm' : '19 mm, schroeven 32 mm'}) gaten aan beide uiteinden van elke zarge- en onderregel, aan de binnenkant. Boor in de bovenste zarge ook gaten voor het blad.`);
  b.stap(`Maak twee zijframes: 2 poten + korte zarge (+ korte onderregel). Lijm + pocket-schroeven; zarge ${terug} mm terug van de buitenkant poot (afstandsklosje).`);
  b.stap('Verbind beide zijframes met de lange zargen. Controleer haaksheid (diagonalen gelijk) voordat de lijm droogt.');
  if (p.onderplank) b.stap('Schroef de latten van de onderplank op de onderregels (voorboren).');
  b.stap(`Leg het ${preset.zitten ? 'zitvlak' : 'blad'} met de goede kant naar beneden op een deken, zet het onderstel ondersteboven erop, centreer en schroef vast via de pocket holes.`);
  b.stap('Afwerken volgens de afwerkingslijst.');
}

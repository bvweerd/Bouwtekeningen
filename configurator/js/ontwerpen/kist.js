// Generieke kist met deksel: liggende planken rond hoekpalen, bodem op regels
// (latten buiten / multiplex binnen), deksel van planken op dwarslatten, scharnieren.
import { parseMaat } from '../catalogus.js';
import { assen, laag, paneel } from '../bouwstenen/basis.js';

const MATERIAAL_BUITEN = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['trall', 'tryckimpregnerat'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['panel', 'konstruktionsvirke', 'trall_gran', 'lakt'] },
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
      { id: 'grepen', label: 'Draaggrepen (kopse kanten)', groep: 'Afmetingen', type: 'keuze', standaard: s.grepen ?? 'geen', opties: [{ waarde: 'geen', label: 'geen' }, { waarde: 'handgat', label: 'handgat in de wand (2× Ø30, uitzagen)' }, { waarde: 'greep', label: 'beugelgreep (beslag)' }] },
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

/** Draaggreep op de kopse kant: handgat (2 gaten Ø30 met ertussen uitzagen, in één plank, ± 50 onder de
 *  bovenkant) of een beugelgreep (beslag, van binnenuit vastgeschroefd). */
function draaggreep(b, soort, { sx, L, hb, t, wand, buiten }) {
  if (!soort || soort === 'geen') return;
  const zr = (d) => { const z = [...d.onder, ...d.boven].map((q) => q[2]); return [Math.min(...z), Math.max(...z)]; };
  if (soort === 'handgat') {
    // de hoogste plank die breed genoeg is (≥ 70: gat 30 + 20 hout boven en onder) en niet te laag zit
    const kand = wand.map((d) => ({ d, z: zr(d) })).filter((x) => x.z[1] - x.z[0] >= 70 && x.z[1] > hb - 160).sort((a, c) => c.z[1] - a.z[1]);
    if (!kand.length) { b.aangepast('Handgat past niet in de bovenste wandplanken (te smal): beugelgreep gebruikt.'); soort = 'greep'; }
    else {
      const zc = Math.max((kand[0].z[0] + kand[0].z[1]) / 2, kand[0].z[1] - 45);
      for (const dy of [-35, 35]) b.gat({ pos: [sx * L / 2, dy, zc], dir: [-sx, 0, 0], d: 30, L: t, label: 'handgat (2× Ø30, ertussen uitzagen, randen afronden)' });
      return;
    }
  }
  b.beslag({ id: 'dorrgrepp', pos: [sx * L / 2, 0, hb - 70], n: [sx, 0, 0], as: [0, 1, 0], maat: [160, 22, 4], label: 'draaggreep', toelichting: buiten ? 'draaggreep op de kopse kant (RVS-schroeven)' : 'draaggreep op de kopse kant (van binnenuit met korte bouten of schroeven)' });
}

function bouwKist(p, b, preset) {
  if (p.materiaal === 'tryck' && /^22x1[24]/.test(p.plank ?? '')) {
    const nieuw = p.plank === '22x145' ? '28x145' : '28x120';
    b.aangepast(`Baspanel ${p.plank.replace('x', ' × ')} bestaat niet geïmpregneerd: trall ${nieuw.replace('x', ' × ')} gebruikt.`);
    p = { ...p, plank: nieuw };
  }
  // Kist op bouwstenen: hoekpalen (hoekbalkjes) binnenin, wanden van liggende planken die van binnenuit
  // door de hoekpalen en bodemregels zijn geschroefd; bodem en deksel van onderaf door hun regels.
  const buiten = !!preset.buiten;
  const A = assen(b);
  const { t, w } = parseMaat(p.plank);
  const pp = 45, paal = '45x45';
  const groepPaal = buiten ? ['tryckimpregnerat', 'konstruktionsvirke'] : ['konstruktionsvirke'];
  const L = p.lengte, B = p.breedte, hb = p.hoogte;
  const xi = L / 2 - t, yi = B / 2 - t;
  if (xi - pp < 80 || yi - pp < 80) { b.melding('fout', 'Kist te klein.'); b.afgebroken = true; return; }
  const filter = /Hoekpaal|Bodemregel/;

  // ---- hoekpalen + bodemregels (eerst: de wanden worden erop geschroefd) ----
  b.begin('Kistromp', 'hoekpalen en bodemregels; wanden van binnenuit vastgeschroefd');
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x0 = sx > 0 ? xi - pp : -xi, y0 = sy > 0 ? yi - pp : -yi;
    A.blok('Hoekpaal', paal, [x0, y0, 0], [x0 + pp, y0 + pp, hb], { groepen: groepPaal, opmerking: 'hoekbalkje: wandplanken van binnenuit erop schroeven' });
  }
  const rs = 45, xb = xi - pp;
  for (const sy of [1, -1]) {
    const y0 = sy > 0 ? yi - rs : -yi;
    A.blok('Bodemregel', '45x45', [-xb, y0, 0], [xb, y0 + rs, rs], { groepen: groepPaal });
  }
  // ---- wanden: lange wanden over de volle lengte, korte wanden ertussen ----
  for (const sy of [1, -1]) paneel(A.sub({ o: [0, sy * yi, 0], u: [1, 0, 0], v: [0, sy, 0] }), { naam: 'Wandplank lang', maat: p.plank, s: [-L / 2, L / 2], r: [0, hb], vlak: 0, kant: 1, spleet: 0, label: 'wandplank–hoekpaal/regel', filter, buiten });
  for (const sx of [1, -1]) {
    const wand = paneel(A.sub({ o: [sx * xi, 0, 0], u: [0, 1, 0], v: [sx, 0, 0] }), { naam: 'Wandplank kort', maat: p.plank, s: [-yi, yi], r: [0, hb], vlak: 0, kant: 1, spleet: 0, label: 'wandplank–hoekpaal', filter, buiten });
    draaggreep(b, p.grepen, { sx, L, hb, t, wand, buiten });
  }
  b.eind();
  // ---- bodem ----
  if (buiten) {
    const lat = '28x120';
    laag(A.sub({ u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Bodemlat', maat: lat, s: [-yi, yi], r: [-xb, xb], vlak: rs, spleet: 10, label: 'bodemlat–regel', filter: /Bodemregel/, buiten, extra: { groepen: ['trall', 'tryckimpregnerat', 'panel'] } });
  } else {
    b.plaat({ naam: 'Bodem', soort: 'plywood', dikte: 12, min: [-xb, -yi, rs], max: [xb, yi, rs + 12] });
    for (const sy of [1, -1]) for (const x of [-xb + 40, 0, xb - 40]) b.schroef({ pos: [x, sy * (yi - rs / 2), 0], dir: [0, 0, 1], door: rs, ontvang: 12, inslag: 8, type: 'traskruv', label: 'bodemregel–bodem (van onderaf)' });
  }

  // ---- deksel: planken op dekselregels, van onderaf door de regels geschroefd ----
  if (p.deksel) {
    const ov = 15, gap = buiten ? 5 : 2;
    const lat = buiten ? '45x45' : '21x69';
    const { t: tla, w: wla } = parseMaat(lat);
    const hl = buiten ? tla : wla;
    const dx = xb - 40;
    const latX = L > (preset.zitten ? 600 : 1000) ? [-dx, 0, dx] : [-dx, dx];
    const latLen = 2 * (yi - 8);
    b.begin('Deksel', 'planken op dekselregels (van onderaf geschroefd), scharnieren aan de achterkant');
    for (const x of latX) A.blok('Dekselregel', lat, [x - tla / 2, -latLen / 2, hb - hl], [x + tla / 2, latLen / 2, hb], buiten ? { groepen: groepPaal } : {});
    const dek = laag(A, { naam: 'Dekselplank', maat: p.plank, s: [-L / 2 - ov, L / 2 + ov], r: [-B / 2 - ov, B / 2 + ov], vlak: hb, verdeling: 'gelijk', spleet: gap, label: 'dekselplank–regel', filter: /Dekselregel/, buiten });
    // greepgat in de voorste dekselplank (2 gaten Ø30, ertussen uitzagen): deksel optillen zonder beslag
    { const q0 = dek.verdeling[0], yg = (q0.a0 + q0.a1) / 2; for (const dx of [-35, 35]) b.gat({ pos: [dx, yg, hb + t], dir: [0, 0, -1], d: 30, L: t, label: 'greepgat (2× Ø30, ertussen uitzagen)' }); }
    b.eind();
    const wEcht = dek.verdeling[0].a1 - dek.verdeling[0].a0;
    // scharnieren buiten op de achterwand, bovenaan (het andere blad onder het deksel)
    const xsch = L > 1000 ? [-(L / 2 - 120), 0, L / 2 - 120] : [-(L / 2 - 120), L / 2 - 120];
    for (const x of xsch) b.beslag({ id: buiten ? 'tgangjarn' : 'gangjarn75', pos: [x, B / 2, hb - (buiten ? 60 : 40)], n: [0, 1, 0], as: [0, 0, 1], draaias: [1, 0, 0], groep: 'deksel', maat: buiten ? [110, 40, 3] : [75, 35, 2], label: buiten ? 'T-scharnier' : 'scharnier 75', toelichting: 'deksel aan de achterwand' });
    // dekselhouder (gasveer/lockstöd) aan beide korte wanden, vóór de achterste hoekpaal: deksel blijft open staan
    // en valt niet dicht (bij kinderkisten soft-close) – zoals bij gekochte kussenboxen
    for (const sx of [1, -1]) b.beslag({ id: 'lockstod', aantal: sx > 0 ? 1 : 0, pos: [sx * xi, yi - pp - 70, hb - 110], n: [-sx, 0, 0], as: [0, 0, 1], maat: [140, 25, 4], label: 'dekselhouder (gasveer)', toelichting: preset.veiligheid ? 'soft-close: deksel valt niet op vingers' : 'houdt het deksel open' });
    b.buiging({ naam: preset.zitten ? 'Dekselplank (iemand zit erop)' : 'Dekselplank (leunen)', L: latX.length === 3 ? dx : 2 * dx, t, w: wEcht, n: 2, P: preset.zitten ? 1000 : 500 });
    if (preset.veiligheid) b.melding('let op', preset.veiligheid);
  }
  const liter = Math.round(((2 * xi) * (2 * yi) * (hb - rs)) / 1e6);
  b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${B} × ${hb + (p.deksel ? t : 0)} mm`);
  b.infoRegel('Inhoud', `± ${liter} liter`);
  b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
  b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, hb], 'v', 'links', 0);
  b.maat('zij', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'onder', 0);
  b.stap('Zaag wandplanken, hoekpalen, bodemregels en dekseldelen op lengte; de bovenste wandplank wordt in de lengte op breedte gerept zodat de hoogte precies klopt.');
  b.stap('Zet de hoekpalen en bodemregels neer en schroef de wandplanken er van binnenuit op (2 schroeven per plank per paal, + lijm): geen schroefkoppen aan de buitenkant.');
  b.stap(`Leg de ${buiten ? 'bodemlatten (spleet voor afwatering)' : 'bodemplaat'} op de bodemregels en schroef ze van onderaf vast.`);
  if (p.deksel) b.stap('Deksel: schroef de planken van onderaf door de dekselregels (die precies binnen de wanden vallen) en monteer de scharnieren aan de achterkant. Monteer aan beide korte wanden een dekselhouder (gasveer) tussen wand en dekselregel.');
}

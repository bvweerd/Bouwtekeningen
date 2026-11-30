// Stuklijst, zaagplan (optimalisatie op standaardlengtes), bevestigingsmiddelen,
// afwerking en kostenraming.

import { oppervlak } from './model.js';

const rnd = (x) => Math.round(x);
const r1 = (x) => Math.round(x * 10) / 10;

// ---------- stuklijst ----------
export function maakStuklijst(delen) {
  const map = new Map();
  for (const d of delen) {
    const hk = [Math.abs(d.hoekA), Math.abs(d.hoekB)].map((h) => h.toFixed(1)).sort().join('/');
    const key = d.soort === 'plaat'
      ? `P|${d.groep}|${d.t}|${rnd(d.plaat.b)}|${rnd(d.plaat.l)}|${d.naam}`
      : `B|${d.groep}|${d.doorsnede}|${rnd(d.lengte)}|${hk}|${d.naam}`;
    if (!map.has(key)) map.set(key, { key, naam: d.naam, soort: d.soort, groep: d.groep, doorsnede: d.doorsnede, t: d.t, w: d.w, lengte: d.lengte, hoekA: d.hoekA, hoekB: d.hoekB, plaat: d.plaat, opmerking: d.opmerking, delen: [] });
    map.get(key).delen.push(d);
  }
  const lijst = [...map.values()].sort((a, b) =>
    (a.soort === b.soort ? 0 : a.soort === 'plaat' ? 1 : -1) ||
    a.groep.localeCompare(b.groep) || b.t * b.w - a.t * a.w || b.lengte - a.lengte);
  lijst.forEach((r, i) => { r.pos = i + 1; r.aantal = r.delen.length; r.delen.forEach((d) => (d.pos = r.pos)); });
  return lijst;
}

// ---------- zaagplan ----------
/**
 * Per (groep, doorsnede): verdeel alle stukken over standaardlengtes.
 * First-fit-decreasing voor elke kandidaat-voorraadlengte, daarna elke plank
 * inkorten tot de kortste standaardlengte die nog past; goedkoopste wint.
 */
export function maakZaagplan(stuklijst, cat) {
  const S = cat.standaardlengtes;
  const kerf = cat.zaagsnede, kop = cat.afkortverlies;
  const perSectie = new Map();
  for (const r of stuklijst.filter((r) => r.soort !== 'plaat')) {
    const k = `${r.groep}|${r.doorsnede}`;
    if (!perSectie.has(k)) perSectie.set(k, { groep: r.groep, doorsnede: r.doorsnede, stukken: [] });
    for (let i = 0; i < r.aantal; i++) perSectie.get(k).stukken.push({ pos: r.pos, lengte: r.lengte, naam: r.naam });
  }
  const resultaat = [];
  for (const sec of perSectie.values()) {
    const stukken = sec.stukken.slice().sort((a, b) => b.lengte - a.lengte);
    const prijsM = cat.prijsPerM(sec.groep, sec.doorsnede);
    let beste = null;
    for (const cap of S) {
      if (stukken[0].lengte + kop > cap && cap !== S[S.length - 1]) continue;
      const planken = [];
      for (const s of stukken) {
        const nodig = s.lengte + kerf;
        let p = planken.find((p) => p.gebruikt + nodig <= cap);
        if (!p) { p = { gebruikt: kop, stukken: [] }; planken.push(p); }
        p.stukken.push(s); p.gebruikt += nodig;
      }
      for (const p of planken) {
        p.lengte = S.find((l) => l >= p.gebruikt - kerf) ?? cap;
        p.te_lang = p.gebruikt - kerf > p.lengte;
        p.rest = p.lengte - p.gebruikt;
      }
      const totaal = planken.reduce((s, p) => s + p.lengte, 0);
      if (!beste || totaal < beste.totaal || (totaal === beste.totaal && planken.length < beste.planken.length)) beste = { planken, totaal };
    }
    // groepeer identieke planken in inkooplijst
    const inkoop = new Map();
    for (const p of beste.planken) inkoop.set(p.lengte, (inkoop.get(p.lengte) ?? 0) + 1);
    const nodigM = stukken.reduce((s, x) => s + x.lengte, 0) / 1000;
    resultaat.push({
      ...sec, prijsPerM: prijsM, planken: beste.planken.sort((a, b) => b.lengte - a.lengte),
      inkoop: [...inkoop.entries()].sort((a, b) => b[0] - a[0]).map(([lengte, aantal]) => ({ lengte, aantal })),
      totaalM: beste.totaal / 1000, nodigM, prijs: Math.round((beste.totaal / 1000) * prijsM),
      benutting: nodigM / (beste.totaal / 1000),
    });
  }
  // platen: één standaardplaat per stuk (geen 2D-nesting in v1)
  const platen = [];
  for (const r of stuklijst.filter((r) => r.soort === 'plaat')) {
    const fmt = cat.kiesPlaatformaat(r.plaat.soort, r.plaat.dikte, r.plaat.b, r.plaat.l);
    platen.push({ pos: r.pos, naam: r.naam, soort: r.plaat.soort, dikte: r.plaat.dikte, b: r.plaat.b, l: r.plaat.l, aantal: r.aantal, formaat: fmt, prijs: fmt ? fmt.prijs * r.aantal : 0 });
  }
  return { secties: resultaat, platen };
}

// ---------- bevestiging ----------
function verpakking(aantal, opties) {
  if (!opties?.length) return { tekst: `${aantal} st`, stuks: aantal };
  const o = [...opties].sort((a, b) => a - b);
  const p = o.find((x) => x >= aantal);
  if (p) return { tekst: `1 × fp ${p}`, stuks: p };
  const g = o[o.length - 1];
  const n = Math.ceil(aantal / g);
  return { tekst: `${n} × fp ${g}`, stuks: n * g };
}

export function maakBevestigingslijst(bev, cat, { lijm = 0, buiten = true } = {}) {
  const map = new Map();
  const matNaam = (m) => cat.bev.materialen[m]?.naam ?? m;
  for (const f of bev) {
    const key = f.soort === 'bout' ? `bout|${f.d}|${f.L}|${f.mat}` : `schroef|${f.type}|${f.L}|${f.mat}`;
    if (!map.has(key)) map.set(key, { ...f, aantal: 0, labels: new Set() });
    const e = map.get(key); e.aantal++; if (f.label) e.labels.add(f.label);
  }
  const regels = [];
  for (const e of map.values()) {
    if (e.soort === 'bout') {
      const prijs = cat.boutPrijs(e.d, e.L, e.mat);
      regels.push({ naam: `Slotbout M${e.d}×${e.L}`, sv: 'Slottbult', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: prijs, prijs: r1(prijs * e.aantal), toelichting: `boorgat Ø${e.gat} mm – ${[...e.labels].join(', ')}` });
      const b = cat.bev.bouten;
      regels.push({ naam: `Ring M${e.d} (groot)`, sv: 'Bricka', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: b.bricka.prijs_st[e.mat], prijs: r1(b.bricka.prijs_st[e.mat] * e.aantal), toelichting: 'onder de moer' });
      regels.push({ naam: `Moer M${e.d}`, sv: 'Mutter', mat: matNaam(e.mat), aantal: e.aantal, kopen: `${e.aantal} st`, prijsSt: b.mutter.prijs_st[e.mat], prijs: r1(b.mutter.prijs_st[e.mat] * e.aantal), toelichting: '' });
    } else {
      const s = cat.bev.schroeven[e.type];
      const reserve = Math.ceil(e.aantal * 1.1);
      const v = verpakking(reserve, s.verpakkingen);
      const prijsSt = cat.schroefPrijs(e.type, e.L, e.mat);
      regels.push({ naam: `${s.naam_nl} ${String(s.diameter).replace('.', ',')}×${e.L}`, sv: s.naam_sv, mat: matNaam(e.mat), aantal: e.aantal, kopen: v.tekst, prijsSt, prijs: r1(prijsSt * v.stuks), toelichting: `${s.voorboren_mm ? `voorboren Ø${String(s.voorboren_mm).replace('.', ',')} bij kopse kant – ` : ''}${[...e.labels].join(', ')}` });
    }
  }
  if (lijm > 0) {
    const l = buiten ? cat.bev.overig.lijm_buiten : cat.bev.overig.lijm_binnen;
    const n = Math.max(1, Math.ceil((lijm * l.ml_per_verbinding) / l.inhoud_ml));
    regels.push({ naam: l.naam_nl, sv: '', mat: '', aantal: lijm, kopen: `${n} × ${l.inhoud_ml} ml`, prijsSt: l.prijs, prijs: n * l.prijs, toelichting: `${lijm} lijmverbindingen` });
  }
  return regels;
}

// ---------- afwerking ----------
export function maakAfwerking(delen, cat, afwerkingId) {
  const m2 = delen.reduce((s, d) => s + oppervlak(d), 0) / 1e6;
  const regels = [];
  const a = cat.afw.afwerkingen[afwerkingId];
  if (a && afwerkingId !== 'geen') {
    const liter = (m2 * a.lagen) / a.dekking_m2_per_l * 1.1;
    // kies combinatie van verpakkingen: grootste eerst, rest met kleinste passende
    const vp = [...a.verpakkingen_l].sort((x, y) => y - x);
    let rest = liter; const koop = [];
    while (rest > 0.01) {
      const past = [...vp].reverse().find((v) => v >= rest);
      const v = past ?? vp[0];
      koop.push(v); rest -= v;
    }
    const totL = koop.reduce((s, x) => s + x, 0);
    const telling = {};
    koop.forEach((v) => (telling[v] = (telling[v] ?? 0) + 1));
    regels.push({ naam: a.naam_nl, aantal: `${r1(liter)} l`, kopen: Object.entries(telling).map(([v, n]) => `${n} × ${String(v).replace('.', ',')} l`).join(' + '), prijs: Math.round(totL * a.prijs_per_l), toelichting: `${r1(m2)} m² × ${a.lagen} lagen, ${a.dekking_m2_per_l} m²/l${a.opmerking ? ' – ' + a.opmerking : ''}` });
  }
  const sp = cat.afw.schuurpapier;
  const pakken = Math.max(1, Math.ceil(m2 / sp.m2_per_pak));
  regels.push({ naam: sp.naam_nl, aantal: `${r1(m2)} m²`, kopen: `${pakken} pak`, prijs: pakken * sp.prijs_per_pak, toelichting: 'randen afronden, splinters weg' });
  return { m2, regels };
}

export function maakKosten({ zaagplan, bevestiging, afwerking }) {
  const hout = zaagplan.secties.reduce((s, x) => s + x.prijs, 0) + zaagplan.platen.reduce((s, x) => s + x.prijs, 0);
  const bev = bevestiging.reduce((s, x) => s + x.prijs, 0);
  const afw = afwerking.regels.reduce((s, x) => s + x.prijs, 0);
  return { hout: Math.round(hout), bevestiging: Math.round(bev), afwerking: Math.round(afw), totaal: Math.round(hout + bev + afw) };
}

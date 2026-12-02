// Catalogus: Zweedse houtmaten, bevestigingsmiddelen en afwerkingen.
// Pure logica (geen fetch/yaml) zodat het ook in Node getest kan worden.

export function parseMaat(maat) {
  const [t, w] = String(maat).split('x').map(Number);
  return { t, w };
}

const r1 = (x) => Math.round(x * 10) / 10;

export class Catalogus {
  constructor(virke, bevestiging, afwerking) {
    this.virke = virke;
    this.bev = bevestiging;
    this.afw = afwerking;
  }

  get standaardlengtes() { return [...this.virke.standaardlengtes_mm].sort((a, b) => a - b); }
  get zaagsnede() { return this.virke.zaagsnede_mm ?? 3; }
  get afkortverlies() { return this.virke.afkortverlies_mm ?? 0; }
  get reststukBruikbaar() { return this.virke.reststuk_bruikbaar_mm ?? 300; }

  item(groep, maat) { return this.virke.groepen[groep]?.doorsneden.find((d) => d.maat === maat); }

  /** Koopbare lengtes voor een doorsnede: [{lengte, prijsPerM, kort}] */
  lengteOpties(groep, maat) {
    const gr = this.virke.groepen[groep];
    const it = this.item(groep, maat);
    const p = this.prijsPerM(groep, maat);
    const lengtes = it?.lengtes ?? gr?.lengtes ?? this.standaardlengtes;
    const opties = lengtes.map((l) => ({ lengte: l, prijsPerM: p, kort: false }));
    if (it?.kort) opties.push({ lengte: it.kort.lengte ?? this.virke.kortregel_mm ?? 2500, prijsPerM: it.kort.prijs_per_m ?? p, kort: true });
    return opties.sort((a, b) => a.lengte - b.lengte);
  }

  bron(groep) { return this.virke.groepen[groep]?.bron ?? this.virke.platen?.[groep]?.bron ?? ''; }

  groep(id) { return this.virke.groepen[id]; }

  /** Zoek doorsnede in (een van) de groepen. Geeft {groep, item} of null. */
  zoekDoorsnede(maat, groepen) {
    for (const g of groepen) {
      const gr = this.virke.groepen[g];
      if (!gr) continue;
      const item = gr.doorsneden.find((d) => d.maat === maat);
      if (item) return { groep: g, item };
    }
    return null;
  }

  /** Alle doorsneden die in de gegeven groepen bestaan (voor keuzelijsten). */
  doorsneden(groepen) {
    const s = new Set();
    for (const g of groepen) for (const d of this.virke.groepen[g]?.doorsneden ?? []) s.add(d.maat);
    return [...s];
  }

  prijsPerM(groep, maat) {
    const gr = this.virke.groepen[groep];
    const item = gr?.doorsneden.find((d) => d.maat === maat);
    if (item?.prijs_per_m) return item.prijs_per_m;
    const { t, w } = parseMaat(maat);
    return r1(t * w * this.virke.prijsindicatie.kr_per_mm2_per_m * (gr?.prijsfactor ?? 1));
  }

  kleur(groep) {
    return this.virke.groepen[groep]?.kleur ?? this.virke.platen?.[groep]?.kleur ?? '#e6c88f';
  }

  /** Dichtheid in kg/m³ van een houtgroep of plaatsoort (voor gewicht en kantelen). */
  dichtheid(groep) {
    return this.virke.groepen[groep]?.dichtheid_kg_m3 ?? this.virke.platen?.[groep]?.dichtheid_kg_m3 ?? this.virke.dichtheid_kg_m3 ?? 480;
  }

  naamGroep(groep) {
    return this.virke.groepen[groep]?.naam_nl ?? this.virke.platen?.[groep]?.naam_nl ?? this.virke.platen?.[groep]?.naam_sv ?? groep;
  }

  // ---------- platen ----------
  plaat(soort) { return this.virke.platen[soort]; }

  /** Standaardformaten [b, l] voor een plaatsoort en dikte. */
  plaatFormaten(soort, dikte) {
    const p = this.virke.platen[soort];
    const f = p.formaten_per_dikte?.[dikte] ?? p.formaten ?? p.breedtes.flatMap((bb) => p.lengtes.map((ll) => [bb, ll]));
    return f.map(([x, y]) => [Math.min(x, y), Math.max(x, y)]);
  }
  plaatIsStroken(soort) { const p = this.virke.platen[soort]; return !!(p.formaten || p.formaten_per_dikte); }

  /** Kies het goedkoopste standaardformaat waar b x l uit gezaagd kan worden. */
  kiesPlaatformaat(soort, dikte, b, l) {
    const p = this.virke.platen[soort];
    if (!p) return null;
    let formaten = p.formaten_per_dikte?.[dikte] ?? p.formaten;
    if (!formaten) {
      formaten = [];
      for (const bb of p.breedtes) for (const ll of p.lengtes) formaten.push([bb, ll]);
    }
    const [kb, kl] = [Math.min(b, l), Math.max(b, l)];
    const kand = formaten
      .map(([fb, fl]) => [Math.min(fb, fl), Math.max(fb, fl)])
      .filter(([fb, fl]) => fb >= kb && fl >= kl)
      .map(([fb, fl]) => ({ b: fb, l: fl, prijs: this.plaatPrijs(soort, dikte, fb, fl) }))
      .sort((a, c) => a.prijs - c.prijs);
    return kand[0] ?? null;
  }

  plaatPrijs(soort, dikte, b, l) {
    const p = this.virke.platen[soort];
    const ref = p.referentieprijzen_sek_2026?.[`${dikte}x${Math.min(b, l)}x${Math.max(b, l)}`];
    if (ref) return ref;
    return Math.round((b * l) / 1e6 * (p.prijs_per_m2?.[dikte] ?? 500));
  }

  // ---------- bevestiging ----------
  /** Kortste schroef van type die minstens minLengte is. */
  kiesSchroef(type, minLengte) {
    const s = this.bev.schroeven[type];
    if (!s) throw new Error(`Onbekend schroeftype ${type}`);
    const L = s.lengtes.find((l) => l >= minLengte - 0.5) ?? s.lengtes[s.lengtes.length - 1];
    return { type, d: s.diameter, L, te_kort: L < minLengte - 0.5 };
  }

  kiesBout(d, klem) {
    const b = this.bev.bouten.slottbult;
    const nodig = klem + this.bev.bouten.hoogte_moer_ring_mm;
    const L = b.lengtes.find((l) => l >= nodig) ?? b.lengtes[b.lengtes.length - 1];
    return { d, L, te_kort: L < nodig };
  }

  schroefPrijs(type, L, mat) {
    const s = this.bev.schroeven[type];
    return r1((s.prijs_per_100mm[mat] ?? 1) * L / 100);
  }

  boutPrijs(d, L, mat) {
    const b = this.bev.bouten.slottbult;
    return r1((b.prijs_per_100mm[mat] ?? 7) * (b.diameterfactor[d] ?? 1) * L / 100);
  }

  // ---------- afwerking ----------
  afwerkingen(buiten) {
    return Object.entries(this.afw.afwerkingen)
      .filter(([, a]) => (buiten ? a.buiten : a.binnen))
      .map(([id, a]) => ({ waarde: id, label: a.naam_nl }));
  }
}

// Configurator-interface: formulier, tabs, rendering en downloads.
import yaml from 'js-yaml';
import { Catalogus } from './catalogus.js';
import { ontwerpen, CATEGORIEEN } from './ontwerpen/index.js';
import { bereken, standaardParams } from './bereken.js';
import { maakTekeningen } from './tekening2d.js';
import { maakHandleiding } from './handleiding.js';
import { Viewer } from './viewer3d.js';
import { STANDAARD_VERKOOP } from './verkoop.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
import { geld as kr, zetValuta, STANDAARD_KOERS } from './valuta.js';
const nl = (x) => String(x).replace('.', ',');
const m = (mm) => `${nl(mm / 1000)} m`;
const kort = (s) => String(s).split(/[,(]/)[0].trim();

let cat, viewer, ontwerp, params = {}, res, svgs = [];
let tab = '3d';

// ---------- instellingen per gebruiker (localStorage) ----------
const opslag = {
  lees(k, std) { try { const v = localStorage.getItem('meubelconf.' + k); return v == null ? std : JSON.parse(v); } catch { return std; } },
  schrijf(k, v) { try { localStorage.setItem('meubelconf.' + k, JSON.stringify(v)); } catch { /* privémodus */ } },
};
let verkoopInst = { ...STANDAARD_VERKOOP, ...opslag.lees('verkoop', {}) };
let voorraadTekst = opslag.lees('voorraad', '');

// ---------- laden ----------
async function laadCatalogus() {
  const bestanden = ['virke_se.yaml', 'bevestiging_se.yaml', 'afwerking_se.yaml'];
  for (const basis of ['../catalogus/', './catalogus/']) {
    try {
      const teksten = await Promise.all(bestanden.map(async (f) => {
        const r = await fetch(basis + f, { cache: 'no-cache' });
        if (!r.ok) throw new Error(`${f}: ${r.status}`);
        return r.text();
      }));
      return new Catalogus(...teksten.map((t) => yaml.load(t)));
    } catch (e) { /* probeer volgende map */ }
  }
  throw new Error('Catalogus niet gevonden. Start een webserver in de hoofdmap van de repository (bijv. python3 -m http.server) en open /configurator/.');
}

function leesHash() {
  const [id, q] = location.hash.slice(1).split('?');
  const o = ontwerpen.find((x) => x.id === id) ?? ontwerpen[0];
  const p = {};
  for (const [k, v] of new URLSearchParams(q ?? '')) {
    const def = o.parameters.find((x) => x.id === k);
    if (!def) continue;
    p[k] = def.type === 'getal' ? Number(v) : def.type === 'vink' ? v === '1' : v;
  }
  return { o, p };
}

function schrijfHash() {
  const std = standaardParams(ontwerp);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== std[k]) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : v);
  const h = `#${ontwerp.id}${q.toString() ? '?' + q : ''}`;
  if (location.hash !== h) history.replaceState(null, '', h);
}

// ---------- formulier ----------
function bouwFormulier() {
  const form = $('#form');
  form.innerHTML = '';
  $('#beschrijving').textContent = ontwerp.beschrijving;
  const groepen = new Map();
  for (const p of ontwerp.parameters) {
    if (!groepen.has(p.groep)) groepen.set(p.groep, []);
    groepen.get(p.groep).push(p);
  }
  for (const [naam, lijst] of groepen) {
    const fs = document.createElement('fieldset');
    fs.innerHTML = `<legend>${esc(naam)}</legend>`;
    for (const p of lijst) { const el = veld(p); el.dataset.param = p.id; fs.appendChild(el); }
    form.appendChild(fs);
  }
  zichtbaarheid();
}

/** Velden die bij de huidige keuzes niet van toepassing zijn, verbergen. */
function zichtbaarheid() {
  const pp = { ...standaardParams(ontwerp), ...params };
  for (const def of ontwerp.parameters) {
    const el = document.querySelector(`.veld[data-param="${def.id}"]`);
    if (el) el.hidden = def.zichtbaar ? !def.zichtbaar(pp) : false;
  }
}

function veld(p) {
  const d = document.createElement('div');
  d.className = 'veld';
  const id = `p_${p.id}`;
  const waarde = params[p.id] ?? p.standaard;
  if (p.type === 'getal') {
    d.innerHTML = `<label for="${id}">${esc(p.label)}</label>
      <span><input type="number" id="${id}" min="${p.min}" max="${p.max}" step="${p.stap}" value="${waarde}"><span class="eenheid">${esc(p.eenheid ?? '')}</span></span>
      <input class="bereik" type="range" aria-label="${esc(p.label)}" min="${p.min}" max="${p.max}" step="${p.stap}" value="${waarde}">
      ${p.hint ? `<span class="hint">${esc(p.hint)}</span>` : ''}`;
    const num = d.querySelector('input[type=number]'), rng = d.querySelector('input[type=range]');
    const zet = (v, bron) => {
      v = Math.min(p.max, Math.max(p.min, Number(v)));
      if (Number.isNaN(v)) return;
      if (bron !== num) num.value = v;
      if (bron !== rng) rng.value = v;
      params[p.id] = v; plan();
    };
    rng.addEventListener('input', () => zet(rng.value, rng));
    num.addEventListener('change', () => zet(num.value, num));
  } else if (p.type === 'keuze' || p.type === 'afwerking') {
    const opties = p.type === 'afwerking' ? cat.afwerkingen(ontwerp.buiten) : p.opties;
    d.innerHTML = `<label for="${id}">${esc(p.label)}</label><select id="${id}">${opties.map((o) => `<option value="${esc(o.waarde)}"${o.waarde === waarde ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    d.querySelector('select').addEventListener('change', (e) => { params[p.id] = e.target.value; plan(); });
  } else if (p.type === 'vink') {
    d.innerHTML = `<label for="${id}">${esc(p.label)}</label><input type="checkbox" id="${id}"${waarde ? ' checked' : ''}>`;
    d.querySelector('input').addEventListener('change', (e) => { params[p.id] = e.target.checked; plan(); });
  }
  return d;
}

// ---------- berekenen + tonen ----------
let timer = null, tekeningVerouderd = true, handleidingVerouderd = true, hlSvgs = [];
function plan() { zichtbaarheid(); clearTimeout(timer); timer = setTimeout(update, 60); }

function update() {
  res = bereken(ontwerp, params, cat, { voorraad: voorraadTekst, verkoop: verkoopInst });
  schrijfHash();
  toonInfo();
  viewer.toon(res);
  toonAfgekeurd();
  tekeningVerouderd = true; handleidingVerouderd = true;
  if (tab === 'tekening') toonTekeningen();
  if (tab === 'handleiding') toonHandleiding();
  toonZaag();
  toonInkoop();
  toonMontage();
  toonVerkoop();
  $('#totaal').innerHTML = `${kr(res.kosten.totaal)} <small>indicatief</small>`;
}

/** Melding over de 3D-weergave als de huidige instellingen niet te bouwen zijn. */
function toonAfgekeurd() {
  const host = $('#viewer');
  let el = host.querySelector('.afgekeurd');
  const leeg = !res.model.delen.length;
  if (!leeg) {
    const aan = res.model.aanpassingen ?? [];
    if (!aan.length) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); host.appendChild(el); }
    el.className = 'afgekeurd aangepast';
    el.innerHTML = `<strong>Instelling aangepast</strong><br>${aan.map(esc).join('<br>')}`;
    return;
  }
  if (!el) { el = document.createElement('div'); host.appendChild(el); }
  el.className = 'afgekeurd';
  const fouten = res.model.meldingen.filter((m) => m.type === 'fout').map((m) => esc(m.tekst));
  el.innerHTML = `<strong>Deze instellingen zijn niet te bouwen</strong>${fouten.length ? `<br>${fouten.join('<br>')}` : ''}<br><small>Je ziet nog het laatste geldige ontwerp.</small>`;
}

function toonInfo() {
  $('#info').innerHTML = `<dl>${res.model.info.map((i) => `<dt>${esc(i.label)}</dt><dd>${esc(i.waarde)}</dd>`).join('')}
    <dt>Hout</dt><dd>${kr(res.kosten.hout)}</dd><dt>Bevestiging</dt><dd>${kr(res.kosten.bevestiging)}</dd><dt>Afwerking</dt><dd>${kr(res.kosten.afwerking)}</dd></dl>`;
  const c = res.controle, nFout = c.meldingen.filter((m) => m.type === 'fout').length;
  $('#controle').innerHTML = `<div class="melding ${nFout ? 'fout' : 'ok'}"><strong>Controle:</strong> ${c.telling.delen} onderdelen, ${c.telling.bouten} bouten en ${c.telling.schroeven} schroeven nagelopen op overlap, uitstekende of missende schroeven, randafstand en samenhang – ${nFout ? `${nFout} probleem/problemen (zie hieronder)` : 'geen problemen gevonden'}.</div>`;
  const cls = { fout: 'fout', 'let op': 'letop', info: 'info' };
  $('#meldingen').innerHTML = res.model.meldingen.map((x) => `<div class="melding ${cls[x.type] ?? 'info'}"><strong>${esc(x.type === 'fout' ? 'Fout' : x.type === 'let op' ? 'Let op' : 'Info')}:</strong> ${esc(x.tekst)}</div>`).join('');
}

function toonTekeningen() {
  if (!tekeningVerouderd) return;
  svgs = maakTekeningen(res);
  $('#bladen').innerHTML = svgs.map((s) => `<div class="blad">${s}</div>`).join('');
  tekeningVerouderd = false;
}

function toonHandleiding() {
  if (!handleidingVerouderd) return;
  hlSvgs = maakHandleiding(res);
  $('#handleiding').innerHTML = hlSvgs.length ? hlSvgs.map((s) => `<div class="blad a4">${s}</div>`).join('') : '<p class="hint">Geen handleiding: deze configuratie kan niet gebouwd worden.</p>';
  handleidingVerouderd = false;
}

function hoek(r) {
  if (r.soort === 'plaat') return '—';
  const a = Math.abs(r.hoekA), b = Math.abs(r.hoekB);
  return !a && !b ? '90° (haaks)' : `${nl(a)}° / ${nl(b)}°`;
}

function stukHtml(st, p) {
  const rad = (st.hoek * Math.PI) / 180;
  const sch = st.hoek > 0 ? ((st.w * Math.tan(rad)) / st.lengte) * 100 : 0;
  const clip = sch ? `clip-path:polygon(${sch}% 0,100% 0,${100 - sch}% 100%,0 100%);` : '';
  return `<div class="stuk" style="left:${(st.offset / p.lengte) * 100}%;width:${(st.lengte / p.lengte) * 100}%;${clip}" title="pos ${st.pos} – ${Math.round(st.lengte)} mm${st.hoek ? `, verstek ${nl(st.hoek)}°` : ''}">${st.pos} · ${Math.round(st.lengte)}</div>`;
}

function toonZaag() {
  const rijen = res.stuklijst.map((r) => `<tr><td class="n">${r.pos}</td><td class="n">${r.aantal}×</td><td>${esc(r.naam)}${r.opmerking ? `<br><small>${esc(r.opmerking)}</small>` : ''}</td>
    <td>${r.soort === 'plaat' ? `plaat ${r.t} mm` : esc(r.doorsnede.replace('x', ' × ')) + (r.rip ? ` → <strong>${Math.round(r.rip)}</strong>` : '')}</td><td class="n">${r.soort === 'plaat' ? `${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : Math.round(r.lengte)}</td><td>${hoek(r)}</td><td>${esc(kort(cat.naamGroep(r.groep)))}</td></tr>`).join('');
  const max = Math.max(...cat.standaardlengtes);
  const t = res.zaagplan.totaal;
  const pct = (x) => (t.gekochtM > 0 ? `${((x / t.gekochtM) * 100).toFixed(1).replace(".", ",")}%` : "—");
  const plan = res.zaagplan.secties.map((s) => `
    <h3>${esc(s.doorsnede.replace('x', ' × '))} · ${esc(kort(cat.naamGroep(s.groep)))} — ${s.inkoop.length ? s.inkoop.map((i) => `${i.aantal}× ${m(i.lengte)}${i.kort ? ' (kortregel)' : ''}`).join(' + ') : 'alles uit eigen voorraad'} <small>(benutting ${Math.round(s.benutting * 100)}%)</small></h3>
    ${s.planken.map((p) => `<div class="plank"><div class="stok${p.voorraad ? ' voorraad' : ''}" style="width:${(p.lengte / max) * 78}%">${p.stukken.map((st) => stukHtml(st, p)).join('')}</div>
      <span class="label${p.restBruikbaar ? ' bruikbaar' : ''}">${p.voorraad ? 'eigen reststuk ' : ''}${m(p.lengte)} · rest ${Math.round(p.rest)} mm ${p.rest < 1 ? '' : p.restBruikbaar ? '→ bewaren' : '→ afval'}</span></div>`).join('')}`).join('');
  const resten = res.zaagplan.secties.flatMap((s) => s.planken.filter((p) => p.restBruikbaar).map((p) => `${s.doorsnede} ${Math.round(p.rest)}`));
  const platen = res.zaagplan.platen.map((p) => p.fout ? `<tr><td colspan="4"><strong>Past op geen standaardplaat:</strong> pos ${p.stukken[0].pos} (${Math.round(p.stukken[0].b)} × ${Math.round(p.stukken[0].l)})</td></tr>` :
    `<tr><td>${esc(cat.plaat(p.soort)?.naam_nl ?? p.soort)} ${p.dikte} × ${p.formaat.b} × ${p.formaat.l}</td><td class="n">${p.aantal}×</td><td>${p.stroken.map((st) => st.stukken.map((x) => `${x.pos}: ${Math.round(x.b)}×${Math.round(x.l)}`).join(' + ')).join('<br>')}${p.perPlaat > 1 ? `<br><small>${p.perPlaat} stroken van ${Math.round(p.strookBreedte)} mm per plaat</small>` : p.strookBreedte < p.formaat.b ? `<br><small>op breedte zagen: ${Math.round(p.strookBreedte)} mm</small>` : ''}</td><td class="n">${nl(p.restM2.toFixed(2))} m²</td></tr>`).join('');
  $('#zaag').innerHTML = `
    <h2>Stuklijst</h2>
    <div class="tabelwrap"><table><thead><tr><th class="n">Pos</th><th class="n">Aantal</th><th>Onderdeel</th><th>Doorsnede</th><th class="n">Lengte mm</th><th>Afkorthoek</th><th>Hout</th></tr></thead><tbody>${rijen}</tbody></table></div>
    <h2>Materiaalbalans (strekkende meters)</h2>
    <div class="tabelwrap"><table><tbody>
      <tr><td>Gekocht</td><td class="n">${nl(t.gekochtM.toFixed(2))} m</td><td class="n">100%</td></tr>
      <tr><td>In onderdelen</td><td class="n">${nl((t.nodigM - t.uitVoorraadM).toFixed(2))} m</td><td class="n">${pct(t.nodigM - t.uitVoorraadM)}</td></tr>
      <tr><td>Zaagsnedes (${cat.zaagsnede} mm) + afkorten kopse kant (${cat.afkortverlies} mm/plank)</td><td class="n">${nl(t.zaagM.toFixed(2))} m</td><td class="n">${pct(t.zaagM)}</td></tr>
      <tr><td>Bruikbare reststukken (≥ ${cat.reststukBruikbaar} mm) – bewaren</td><td class="n">${nl(t.restBruikbaarM.toFixed(2))} m</td><td class="n">${pct(t.restBruikbaarM)}</td></tr>
      <tr><td>Afval (korter dan ${cat.reststukBruikbaar} mm)</td><td class="n">${nl(t.afvalM.toFixed(2))} m</td><td class="n">${pct(t.afvalM)}</td></tr>
      ${t.genestM > 0.001 ? `<tr><td><small>Bespaard door verstekstukken in elkaar te zagen</small></td><td class="n"><small>${nl(t.genestM.toFixed(2))} m</small></td><td></td></tr>` : ''}
      ${t.uitVoorraadM > 0.001 ? `<tr><td><small>Uit eigen reststukken gehaald</small></td><td class="n"><small>${nl(t.uitVoorraadM.toFixed(2))} m</small></td><td></td></tr>` : ''}
    </tbody></table></div>
    <h2>Zaagplan</h2>
    <p class="hint" style="color:var(--zacht)">Elke balk is een plank zoals je hem koopt (gestreept = rest). Schuine stukken zijn in elkaar gepast zodat ze één zaagsnede delen. Begin elke plank met ${cat.afkortverlies} mm haaks afkorten.</p>
    <div class="zaagplan">${plan}</div>
    ${resten.length ? `<h2>Reststukken na dit project</h2><p>Bewaar deze en vul ze in bij <em>Eigen reststukken gebruiken</em> voor je volgende project:</p><pre><code>${esc(resten.join('\n'))}</code></pre>` : ''}
    ${platen ? `<h2>Plaatmateriaal – indeling</h2><div class="tabelwrap"><table><thead><tr><th>Plaat (kopen)</th><th class="n">Aantal</th><th>Onderdelen per plaat/strook (pos: b × l)</th><th class="n">Rest</th></tr></thead><tbody>${platen}</tbody></table></div>` : ''}`;
}

function toonInkoop() {
  const hout = [];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop)
    hout.push(`<tr><td>${esc(s.doorsnede.replace('x', ' × '))} ${esc(kort(cat.naamGroep(s.groep)))}<br><small>${esc(cat.groep(s.groep)?.naam_sv ?? '')} · ${esc(cat.bron(s.groep))}</small></td><td class="n">${i.aantal}×</td><td class="n">${m(i.lengte)}${i.kort ? '<br><small>kortregel</small>' : ''}</td><td class="n">${nl(i.prijsPerM)} kr/m</td><td class="n">${kr(i.aantal * i.lengte / 1000 * i.prijsPerM)}</td></tr>`);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout))
    hout.push(`<tr><td>${esc(cat.plaat(p.soort)?.naam_nl ?? p.soort)}<br><small>${esc(cat.plaat(p.soort)?.naam_sv ?? '')} · ${esc(cat.bron(p.soort))}</small></td><td class="n">${p.aantal}×</td><td class="n">${p.dikte} × ${p.formaat?.b} × ${p.formaat?.l}</td><td class="n"></td><td class="n">${kr(p.prijs)}</td></tr>`);
  const bev = res.bevestiging.map((b) => `<tr><td>${esc(b.naam)}${b.sv ? ` <small>(${esc(b.sv)})</small>` : ''}<br><small>${esc(b.toelichting)}</small></td><td>${esc(kort(b.mat))}</td><td class="n">${b.aantal}</td><td class="n">${esc(b.kopen)}</td><td class="n">${kr(b.prijs)}</td></tr>`).join('');
  const afw = res.afwerking.regels.map((a) => `<tr><td>${esc(a.naam)}<br><small>${esc(a.toelichting)}</small></td><td class="n">${esc(a.aantal)}</td><td class="n">${esc(a.kopen)}</td><td class="n">${kr(a.prijs)}</td></tr>`).join('');
  const k = res.kosten;
  $('#inkoop').innerHTML = `
    <h2>Hout</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Aantal</th><th class="n">Lengte / maat</th><th class="n">Prijs</th><th class="n">Totaal</th></tr></thead><tbody>${hout.join('')}<tr class="som"><td colspan="4">Subtotaal hout</td><td class="n">${kr(k.hout)}</td></tr></tbody></table></div>
    <h2>Bevestigingsmiddelen</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th>Materiaal</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${bev}<tr class="som"><td colspan="4">Subtotaal bevestiging</td><td class="n">${kr(k.bevestiging)}</td></tr></tbody></table></div>
    <h2>Afwerking</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${afw}<tr class="som"><td colspan="3">Subtotaal afwerking</td><td class="n">${kr(k.afwerking)}</td></tr></tbody></table></div>
    <h2>Totaal</h2><div class="tabelwrap"><table><tbody>
      <tr><td>Hout en plaatmateriaal</td><td class="n">${kr(k.hout)}</td></tr><tr><td>Bevestigingsmiddelen</td><td class="n">${kr(k.bevestiging)}</td></tr>
      <tr><td>Afwerking + schuurpapier</td><td class="n">${kr(k.afwerking)}</td></tr><tr class="som"><td>Totaal (indicatief)</td><td class="n">${kr(k.totaal)}</td></tr><tr><td>Geschat totaalgewicht (hout, zonder kussens)</td><td class="n">ca. ${Math.round(res.gewicht)} kg</td></tr></tbody></table></div>`;
}

function toonVerkoop() {
  const v = res.verkoop;
  const restwaarde = res.zaagplan.secties.reduce((t, s) => t + s.planken.filter((p) => p.restBruikbaar && !p.voorraad).reduce((u, p) => u + (p.rest / 1000) * (p.prijsPerM ?? s.prijsPerM), 0), 0);
  const u = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;
  $('#verkoop').innerHTML = `
    <div class="grid2">
      <div class="kaart"><h3>Adviesprijs</h3><div class="groot">${kr(v.advies)}</div><p>kostprijs + ${nl(v.uren.toFixed(1))} uur × ${v.instellingen.uurtarief} kr</p></div>
      <div class="kaart"><h3>Ondergrens</h3><div class="groot">${kr(v.minimum)}</div><p>alleen materiaal, opslag en slijtage – je werkt dan gratis</p></div>
      ${v.markt ? `<div class="kaart"><h3>Vergelijking winkel</h3><div class="groot">${kr(v.markt.prijs)}</div><p>${esc(v.markt.omschrijving)}<br><small>${esc(v.markt.bron)}</small></p></div>` : ''}
    </div>
    <h2>Prijsopbouw</h2>
    <div class="tabelwrap"><table><tbody>
      <tr><td>Materiaal (hout, bevestiging, afwerking)</td><td class="n">${kr(v.materiaal)}</td></tr>
      <tr><td>Opslag materiaal ${v.instellingen.opslag}% <small>(ophalen, transport, afkeur)</small></td><td class="n">${kr(v.opslag)}</td></tr>
      <tr><td>Slijtage gereedschap ${v.instellingen.slijtage} kr/u</td><td class="n">${kr(v.slijtage)}</td></tr>
      <tr class="som"><td>Kostprijs</td><td class="n">${kr(v.kostprijs)}</td></tr>
      <tr><td>Arbeid ${nl(v.uren.toFixed(1))} u × ${v.instellingen.uurtarief} kr/u</td><td class="n">${kr(v.arbeid)}</td></tr>
      <tr class="som"><td>Adviesprijs (afgerond op 50 kr)</td><td class="n">${kr(v.advies)}</td></tr>
      ${restwaarde > 1 ? `<tr><td><small>Waarvan in bruikbare reststukken (blijven van jou)</small></td><td class="n"><small>${kr(restwaarde)}</small></td></tr>` : ''}
    </tbody></table></div>
    <h2>Tijdschatting</h2>
    <div class="tabelwrap"><table><thead><tr><th>Werk</th><th class="n">Tijd</th></tr></thead><tbody>
      ${v.tijd.regels.map((r) => `<tr><td>${esc(r.label)}</td><td class="n">${u(r.min)}</td></tr>`).join('')}
      <tr class="som"><td>Totaal${v.instellingen.efficientie !== 100 ? ` bij werktempo ${v.instellingen.efficientie}%` : ''}</td><td class="n">${u(v.uren * 60)}</td></tr>
    </tbody></table></div>
    <h2>Goed om te weten</h2>
    <ul class="stappen">
      <li>Een zelfgemaakt meubel van 45 mm massief hout is steviger dan de meeste bouwpakketten. Je kunt dus boven de winkelprijs zitten, zeker op lokale markten of via Blocket/Facebook Marketplace.</li>
      <li>Hobbymatig verkopen in Zweden: de winst (opbrengst min kosten) geef je op als <em>hobbyverksamhet</em> in je aangifte. Onder de omzetgrens (in 2025 120 000 kr per jaar) hoef je in de regel geen moms te rekenen. Controleer de actuele regels bij Skatteverket.</li>
      <li>De tijdschatting is een vuistregel. Houd bij je eerste projecten je echte uren bij en zet het werktempo bij <em>Verkoopinstellingen</em> goed.</li>
    </ul>`;
}

function toonMontage() {
  const st = res.model.sterkte ?? [];
  const nl1 = (x) => x.toFixed(1).replace('.', ',');
  const sterkte = st.length ? `<h2>Sterkte</h2>
    <p class="hint" style="color:var(--zacht)">Vereenvoudigde berekening: E = 9 000 N/mm², toelaatbare buigspanning 12 N/mm² (incl. veiligheid), belasting × 1,5. Doorbuiging comfortgrens L/200 (overspanning) en L/100 (uitkraging).</p>
    <div class="tabelwrap"><table><thead><tr><th>Situatie</th><th class="n">Overspanning</th><th class="n">Last</th><th class="n">Doorbuiging</th><th class="n">Spanning</th><th></th></tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(r.naam)}</td><td class="n">${Math.round(r.L)} mm${r.soort === 'uitkraging' ? ' (uitkraging)' : ''}</td><td class="n">${Math.round(r.P / 10)} kg</td><td class="n">${nl1(r.doorbuiging)} / ${nl1(r.max)} mm</td><td class="n">${nl1(r.sigma)} / ${r.fmd} N/mm²</td><td>${r.sigma > r.fmd ? '❌ te zwak' : r.doorbuiging > r.max ? '⚠️ verend' : '✅'}</td></tr>`).join('')}
    </tbody></table></div>` : '';
  const c = res.controle;
  const fout = c.meldingen;
  $('#montage').innerHTML = `<h2>Montagestappen – ${esc(ontwerp.naam)}</h2><ol class="stappen">${res.model.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${sterkte}
    <h2>Automatische controle</h2>
    <p>Bij elke wijziging worden ${c.telling.delen} onderdelen, ${c.telling.bouten} bouten en ${c.telling.schroeven} schroeven nagelopen:</p>
    <ul class="stappen">
      <li>Onderdelen mogen elkaar niet doordringen (3D-botsingstest).</li>
      <li>Elke bout moet over zijn hele lengte door hout gaan; boutgaten ≥ 2·d van de zijkant en ≥ 4·d van de kopse kant.</li>
      <li>Elke schroef moet in hout beginnen en met de punt in het tweede onderdeel eindigen, zonder uit te steken.</li>
      <li>Alle onderdelen vormen één geheel.</li>
      <li>Kantelen bij 100 kg op het uiteinde, en gewicht.</li>
    </ul>
    <p>${fout.length ? fout.map((m) => `<div class="melding ${m.type === 'fout' ? 'fout' : 'letop'}">${esc(m.tekst)}</div>`).join('') : '<div class="melding ok">Geen problemen gevonden.</div>'}</p>`;
}

// ---------- downloads ----------
function download(blob, naam) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = naam;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const bestandsnaam = (ext) => `${ontwerp.id}-${Math.round(res.grenzen.maat[0])}x${Math.round(res.grenzen.maat[1])}x${Math.round(res.grenzen.maat[2])}.${ext}`;
const csv = (rijen) => new Blob(['﻿' + rijen.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv' });

function zaagCsv() {
  const r = [['Pos', 'Aantal', 'Onderdeel', 'Doorsnede', 'Lengte (mm)', 'Hoek A', 'Hoek B', 'Hout', 'Opmerking']];
  for (const s of res.stuklijst) r.push([s.pos, s.aantal, s.naam, s.soort === 'plaat' ? `plaat ${s.t}` : s.doorsnede, s.soort === 'plaat' ? `${Math.round(s.plaat.b)}x${Math.round(s.plaat.l)}` : Math.round(s.lengte), nl(Math.abs(s.hoekA)), nl(Math.abs(s.hoekB)), kort(cat.naamGroep(s.groep)), s.opmerking ?? '']);
  r.push([]); r.push(['Zaagplan']);
  for (const s of res.zaagplan.secties) s.planken.forEach((p, i) => r.push([`${s.doorsnede} plank ${i + 1}`, p.lengte, p.stukken.map((st) => `${st.pos}:${Math.round(st.lengte)}`).join(' | '), `rest ${Math.round(p.rest)}`]));
  return csv(r);
}

function inkoopCsv() {
  const r = [['Categorie', 'Artikel', 'Zweeds', 'Aantal', 'Kopen', 'Prijs (SEK)']];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop) r.push(['Hout', `${s.doorsnede} ${kort(cat.naamGroep(s.groep))} ${i.lengte} mm${i.kort ? ' (kortregel)' : ''}`, cat.groep(s.groep)?.naam_sv, i.aantal, `${i.aantal} x ${i.lengte}`, Math.round(i.aantal * i.lengte / 1000 * i.prijsPerM)]);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout)) r.push(['Plaat', `${p.dikte}x${p.formaat?.b}x${p.formaat?.l}`, cat.plaat(p.soort)?.naam_sv, p.aantal, p.aantal, p.prijs]);
  for (const b of res.bevestiging) r.push(['Bevestiging', `${b.naam} ${b.mat}`, b.sv, b.aantal, b.kopen, b.prijs]);
  for (const a of res.afwerking.regels) r.push(['Afwerking', a.naam, '', a.aantal, a.kopen, a.prijs]);
  r.push(['Totaal', '', '', '', '', res.kosten.totaal]);
  return csv(r);
}

// ---------- start ----------
// Verkoopprijs-berekening alleen voor de beheerder. Let op: dit is een statische site zonder login,
// dus dit verbergt de functie alleen (geen echte beveiliging). Aanzetten: open de configurator met
// ?beheer=aan in de adresbalk (wordt onthouden in deze browser), uitzetten met ?beheer=uit.
function beheerModus() {
  const q = new URLSearchParams(location.search).get('beheer');
  if (q === 'aan') opslag.schrijf('beheer', true);
  if (q === 'uit') opslag.schrijf('beheer', false);
  const aan = !!opslag.lees('beheer', false);
  for (const el of [document.querySelector('[role=tab][data-tab=verkoop]'), $('#verkoopBlok')]) if (el) el.hidden = !aan;
  return aan;
}

// valuta: kr of € (koers instelbaar, onthouden in de browser)
function valutaInstellen() {
  const sel = $('#valuta'), kIn = $('#koers');
  sel.value = opslag.lees('valuta', 'SEK'); kIn.value = opslag.lees('koers', STANDAARD_KOERS);
  const zet = () => { zetValuta(sel.value, Number(kIn.value)); kIn.parentElement.hidden = sel.value !== 'EUR'; };
  zet();
  sel.addEventListener('change', () => { opslag.schrijf('valuta', sel.value); zet(); plan(); });
  kIn.addEventListener('change', () => { opslag.schrijf('koers', Number(kIn.value) || STANDAARD_KOERS); zet(); plan(); });
}

async function start() {
  beheerModus();
  valutaInstellen();
  try { cat = await laadCatalogus(); }
  catch (e) { document.body.innerHTML = `<div style="padding:24px;max-width:640px"><h2>Kan niet starten</h2><p>${esc(e.message)}</p></div>`; return; }
  const kopHoogte = () => document.documentElement.style.setProperty('--kop', `${document.querySelector('.kop').offsetHeight}px`);
  kopHoogte(); window.addEventListener('resize', kopHoogte);
  viewer = new Viewer($('#viewer'));
  const sel = $('#ontwerp');
  const cats = [...CATEGORIEEN, ...new Set(ontwerpen.map((o) => o.categorie))].filter((c, i, a) => a.indexOf(c) === i);
  sel.innerHTML = cats.map((c) => {
    const lijst = ontwerpen.filter((o) => (o.categorie ?? 'Overig') === c).sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
    return lijst.length ? `<optgroup label="${esc(c)}">${lijst.map((o) => `<option value="${o.id}">${esc(o.naam)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const kies = (o, p = {}) => { ontwerp = o; params = { ...standaardParams(o), ...p }; sel.value = o.id; bouwFormulier(); update(); };
  const h = leesHash(); kies(h.o, h.p);
  sel.addEventListener('change', () => kies(ontwerpen.find((o) => o.id === sel.value)));
  window.addEventListener('hashchange', () => { const x = leesHash(); if (x.o.id !== ontwerp.id) kies(x.o, x.p); });

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', x === b));
    document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.dataset.tab !== tab));
    if (tab === 'tekening') toonTekeningen();
    if (tab === 'handleiding') toonHandleiding();
    if (tab === '3d') viewer.resize();
  }));
  $('#reset').addEventListener('click', () => kies(ontwerp));
  const vt = $('#voorraad'); vt.value = voorraadTekst;
  if (voorraadTekst) $('#voorraadBlok').open = true;
  vt.addEventListener('input', () => { voorraadTekst = vt.value; opslag.schrijf('voorraad', voorraadTekst); plan(); });
  for (const k of Object.keys(STANDAARD_VERKOOP)) {
    const el = $('#v_' + k); el.value = verkoopInst[k];
    el.addEventListener('change', () => { verkoopInst[k] = Number(el.value) || STANDAARD_VERKOOP[k]; opslag.schrijf('verkoop', verkoopInst); plan(); });
  }
  $('#deel').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); $('#deel').textContent = 'Gekopieerd ✓'; } catch { $('#deel').textContent = 'Kopiëren mislukt'; }
    setTimeout(() => ($('#deel').textContent = 'Link kopiëren'), 1600);
  });
  $('#explode').addEventListener('input', (e) => viewer.zetExplode(Number(e.target.value)));
  $('#toonBev').addEventListener('change', (e) => viewer.zetBevestiging(e.target.checked));
  $('#passend').addEventListener('click', () => viewer.passend(res));
  $('#dlPng').addEventListener('click', async () => download(await (await fetch(viewer.png())).blob(), bestandsnaam('png')));
  $('#dlGlb').addEventListener('click', async () => download(await viewer.exportGLB(), bestandsnaam('glb')));
  $('#dlObj').addEventListener('click', () => download(viewer.exportOBJ(), bestandsnaam('obj')));
  $('#dlZaag').addEventListener('click', () => download(zaagCsv(), bestandsnaam('zaaglijst.csv')));
  $('#dlInkoop').addEventListener('click', () => download(inkoopCsv(), bestandsnaam('inkoop.csv')));
  $('#dlSvg').addEventListener('click', () => { toonTekeningen(); svgs.forEach((s, i) => setTimeout(() => download(new Blob([s], { type: 'image/svg+xml' }), bestandsnaam(`blad${i + 1}.svg`)), i * 300)); });
  // afdrukken: op de handleiding-tab de handleiding (A4 staand), anders de werktekeningen (A3 liggend)
  const voorbereidPrint = () => {
    const hl = tab === 'handleiding';
    if (hl) toonHandleiding(); else toonTekeningen();
    $('#printbladen').classList.toggle('a4', hl);
    $('#printbladen').innerHTML = (hl ? hlSvgs : svgs).join('');
  };
  window.addEventListener('beforeprint', voorbereidPrint);
  $('#print').addEventListener('click', () => { voorbereidPrint(); window.print(); });
  $('#printHl').addEventListener('click', () => { voorbereidPrint(); window.print(); });
}

start();

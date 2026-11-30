// Configurator-interface: formulier, tabs, rendering en downloads.
import yaml from 'js-yaml';
import { Catalogus } from './catalogus.js';
import { ontwerpen } from './ontwerpen/index.js';
import { bereken, standaardParams } from './bereken.js';
import { maakTekeningen } from './tekening2d.js';
import { Viewer } from './viewer3d.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kr = (x) => `${Math.round(x).toLocaleString('sv-SE')} kr`;
const nl = (x) => String(x).replace('.', ',');
const m = (mm) => `${nl(mm / 1000)} m`;
const kort = (s) => String(s).split(/[,(]/)[0].trim();

let cat, viewer, ontwerp, params = {}, res, svgs = [];
let tab = '3d';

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
    for (const p of lijst) fs.appendChild(veld(p));
    form.appendChild(fs);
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
let timer = null, tekeningVerouderd = true;
function plan() { clearTimeout(timer); timer = setTimeout(update, 60); }

function update() {
  res = bereken(ontwerp, params, cat);
  schrijfHash();
  toonInfo();
  viewer.toon(res);
  tekeningVerouderd = true;
  if (tab === 'tekening') toonTekeningen();
  toonZaag();
  toonInkoop();
  toonMontage();
  $('#totaal').innerHTML = `${kr(res.kosten.totaal)} <small>indicatief</small>`;
}

function toonInfo() {
  $('#info').innerHTML = `<dl>${res.model.info.map((i) => `<dt>${esc(i.label)}</dt><dd>${esc(i.waarde)}</dd>`).join('')}
    <dt>Hout</dt><dd>${kr(res.kosten.hout)}</dd><dt>Bevestiging</dt><dd>${kr(res.kosten.bevestiging)}</dd><dt>Afwerking</dt><dd>${kr(res.kosten.afwerking)}</dd></dl>`;
  const cls = { fout: 'fout', 'let op': 'letop', info: 'info' };
  $('#meldingen').innerHTML = res.model.meldingen.map((x) => `<div class="melding ${cls[x.type] ?? 'info'}"><strong>${esc(x.type === 'fout' ? 'Fout' : x.type === 'let op' ? 'Let op' : 'Info')}:</strong> ${esc(x.tekst)}</div>`).join('');
}

function toonTekeningen() {
  if (!tekeningVerouderd) return;
  svgs = maakTekeningen(res);
  $('#bladen').innerHTML = svgs.map((s) => `<div class="blad">${s}</div>`).join('');
  tekeningVerouderd = false;
}

function hoek(r) {
  if (r.soort === 'plaat') return '—';
  const a = Math.abs(r.hoekA), b = Math.abs(r.hoekB);
  return !a && !b ? '90° (haaks)' : `${nl(a)}° / ${nl(b)}°`;
}

function toonZaag() {
  const rijen = res.stuklijst.map((r) => `<tr><td class="n">${r.pos}</td><td class="n">${r.aantal}×</td><td>${esc(r.naam)}${r.opmerking ? `<br><small>${esc(r.opmerking)}</small>` : ''}</td>
    <td>${r.soort === 'plaat' ? `plaat ${r.t} mm` : esc(r.doorsnede.replace('x', ' × '))}</td><td class="n">${r.soort === 'plaat' ? `${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : Math.round(r.lengte)}</td><td>${hoek(r)}</td><td>${esc(kort(cat.naamGroep(r.groep)))}</td></tr>`).join('');
  const max = Math.max(...cat.standaardlengtes);
  const plan = res.zaagplan.secties.map((s) => `
    <h3>${esc(s.doorsnede.replace('x', ' × '))} · ${esc(kort(cat.naamGroep(s.groep)))} — ${s.inkoop.map((i) => `${i.aantal}× ${m(i.lengte)}`).join(' + ')} <small>(benutting ${Math.round(s.benutting * 100)}%)</small></h3>
    ${s.planken.map((p) => {
      let x = cat.afkortverlies;
      const stukken = p.stukken.map((st) => { const el = `<div class="stuk" style="left:${(x / p.lengte) * 100}%;width:${(st.lengte / p.lengte) * 100}%" title="pos ${st.pos} – ${Math.round(st.lengte)} mm">${st.pos} · ${Math.round(st.lengte)}</div>`; x += st.lengte + cat.zaagsnede; return el; }).join('');
      return `<div class="plank"><div class="stok" style="width:${(p.lengte / max) * 78}%">${stukken}</div><span class="label">${m(p.lengte)} · rest ${Math.max(0, Math.round(p.rest))} mm</span></div>`;
    }).join('')}`).join('');
  const platen = res.zaagplan.platen.map((p) => `<tr><td class="n">${p.pos}</td><td>${esc(p.naam)}</td><td class="n">${p.dikte} × ${Math.round(p.b)} × ${Math.round(p.l)}</td><td>${p.formaat ? `${p.dikte} × ${p.formaat.b} × ${p.formaat.l}` : '<strong>past niet</strong>'}</td><td class="n">${p.aantal}</td></tr>`).join('');
  $('#zaag').innerHTML = `
    <h2>Stuklijst</h2>
    <div class="tabelwrap"><table><thead><tr><th class="n">Pos</th><th class="n">Aantal</th><th>Onderdeel</th><th>Doorsnede</th><th class="n">Lengte mm</th><th>Afkorthoek</th><th>Hout</th></tr></thead><tbody>${rijen}</tbody></table></div>
    <h2>Zaagplan</h2>
    <p class="hint" style="color:var(--zacht)">Zaagsnede ${cat.zaagsnede} mm, ${cat.afkortverlies} mm afkortverlies per plank. Hoekstukken zijn gerekend op punt-tot-punt lengte.</p>
    <div class="zaagplan">${plan}</div>
    ${platen ? `<h2>Plaatmateriaal</h2><div class="tabelwrap"><table><thead><tr><th class="n">Pos</th><th>Onderdeel</th><th class="n">Maat</th><th>Uit standaardplaat</th><th class="n">Aantal</th></tr></thead><tbody>${platen}</tbody></table></div>` : ''}`;
}

function toonInkoop() {
  const hout = [];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop)
    hout.push(`<tr><td>${esc(s.doorsnede.replace('x', ' × '))} ${esc(kort(cat.naamGroep(s.groep)))}<br><small>${esc(cat.groep(s.groep)?.naam_sv ?? '')}</small></td><td class="n">${i.aantal}×</td><td class="n">${m(i.lengte)}</td><td class="n">${nl(s.prijsPerM)} kr/m</td><td class="n">${kr(i.aantal * i.lengte / 1000 * s.prijsPerM)}</td></tr>`);
  for (const p of res.zaagplan.platen)
    hout.push(`<tr><td>${esc(cat.plaat(p.soort)?.naam_nl ?? p.soort)}<br><small>${esc(cat.plaat(p.soort)?.naam_sv ?? '')}</small></td><td class="n">${p.aantal}×</td><td class="n">${p.dikte} × ${p.formaat?.b} × ${p.formaat?.l}</td><td class="n"></td><td class="n">${kr(p.prijs)}</td></tr>`);
  const bev = res.bevestiging.map((b) => `<tr><td>${esc(b.naam)}${b.sv ? ` <small>(${esc(b.sv)})</small>` : ''}<br><small>${esc(b.toelichting)}</small></td><td>${esc(kort(b.mat))}</td><td class="n">${b.aantal}</td><td class="n">${esc(b.kopen)}</td><td class="n">${kr(b.prijs)}</td></tr>`).join('');
  const afw = res.afwerking.regels.map((a) => `<tr><td>${esc(a.naam)}<br><small>${esc(a.toelichting)}</small></td><td class="n">${esc(a.aantal)}</td><td class="n">${esc(a.kopen)}</td><td class="n">${kr(a.prijs)}</td></tr>`).join('');
  const k = res.kosten;
  $('#inkoop').innerHTML = `
    <h2>Hout</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Aantal</th><th class="n">Lengte / maat</th><th class="n">Prijs</th><th class="n">Totaal</th></tr></thead><tbody>${hout.join('')}<tr class="som"><td colspan="4">Subtotaal hout</td><td class="n">${kr(k.hout)}</td></tr></tbody></table></div>
    <h2>Bevestigingsmiddelen</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th>Materiaal</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${bev}<tr class="som"><td colspan="4">Subtotaal bevestiging</td><td class="n">${kr(k.bevestiging)}</td></tr></tbody></table></div>
    <h2>Afwerking</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${afw}<tr class="som"><td colspan="3">Subtotaal afwerking</td><td class="n">${kr(k.afwerking)}</td></tr></tbody></table></div>
    <h2>Totaal</h2><div class="tabelwrap"><table><tbody>
      <tr><td>Hout en plaatmateriaal</td><td class="n">${kr(k.hout)}</td></tr><tr><td>Bevestigingsmiddelen</td><td class="n">${kr(k.bevestiging)}</td></tr>
      <tr><td>Afwerking + schuurpapier</td><td class="n">${kr(k.afwerking)}</td></tr><tr class="som"><td>Totaal (indicatief)</td><td class="n">${kr(k.totaal)}</td></tr></tbody></table></div>`;
}

function toonMontage() {
  $('#montage').innerHTML = `<h2>Montagestappen – ${esc(ontwerp.naam)}</h2><ol class="stappen">${res.model.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;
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
  for (const s of res.zaagplan.secties) for (const i of s.inkoop) r.push(['Hout', `${s.doorsnede} ${kort(cat.naamGroep(s.groep))} ${i.lengte} mm`, cat.groep(s.groep)?.naam_sv, i.aantal, `${i.aantal} x ${i.lengte}`, Math.round(i.aantal * i.lengte / 1000 * s.prijsPerM)]);
  for (const p of res.zaagplan.platen) r.push(['Plaat', `${p.dikte}x${p.formaat?.b}x${p.formaat?.l}`, cat.plaat(p.soort)?.naam_sv, p.aantal, p.aantal, p.prijs]);
  for (const b of res.bevestiging) r.push(['Bevestiging', `${b.naam} ${b.mat}`, b.sv, b.aantal, b.kopen, b.prijs]);
  for (const a of res.afwerking.regels) r.push(['Afwerking', a.naam, '', a.aantal, a.kopen, a.prijs]);
  r.push(['Totaal', '', '', '', '', res.kosten.totaal]);
  return csv(r);
}

// ---------- start ----------
async function start() {
  try { cat = await laadCatalogus(); }
  catch (e) { document.body.innerHTML = `<div style="padding:24px;max-width:640px"><h2>Kan niet starten</h2><p>${esc(e.message)}</p></div>`; return; }
  viewer = new Viewer($('#viewer'));
  const sel = $('#ontwerp');
  sel.innerHTML = ontwerpen.map((o) => `<option value="${o.id}">${esc(o.naam)}</option>`).join('');
  const kies = (o, p = {}) => { ontwerp = o; params = { ...standaardParams(o), ...p }; sel.value = o.id; bouwFormulier(); update(); };
  const h = leesHash(); kies(h.o, h.p);
  sel.addEventListener('change', () => kies(ontwerpen.find((o) => o.id === sel.value)));
  window.addEventListener('hashchange', () => { const x = leesHash(); if (x.o.id !== ontwerp.id) kies(x.o, x.p); });

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-selected', x === b));
    document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.dataset.tab !== tab));
    if (tab === 'tekening') toonTekeningen();
    if (tab === '3d') viewer.resize();
  }));
  $('#reset').addEventListener('click', () => kies(ontwerp));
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
  const voorbereidPrint = () => { toonTekeningen(); $('#printbladen').innerHTML = svgs.join(''); };
  window.addEventListener('beforeprint', voorbereidPrint);
  $('#print').addEventListener('click', () => { voorbereidPrint(); window.print(); });
}

start();

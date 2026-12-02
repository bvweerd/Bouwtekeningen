// Tab Zaaglijst: stuklijst, materiaalbalans, zaagplan, reststukken en plaatindeling. Zuiver: res → html.
import { esc, nl, m, kort, doorsnede } from '../opmaak.js';
import { reststukken } from '../afgeleid.js';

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

export function zaagHtml(res, { cat }) {
  const rijen = res.stuklijst.map((r) => `<tr><td class="n">${r.pos}</td><td class="n">${r.aantal}×</td><td>${esc(r.naam)}${r.opmerking ? `<br><small>${esc(r.opmerking)}</small>` : ''}</td>
    <td>${r.soort === 'plaat' ? `plaat ${r.t} mm` : esc(doorsnede(r.doorsnede)) + (r.rip ? ` → <strong>${Math.round(r.rip)}</strong>` : '')}</td><td class="n">${r.soort === 'plaat' ? `${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : Math.round(r.lengte)}</td><td>${hoek(r)}</td><td>${esc(kort(cat.naamGroep(r.groep)))}</td></tr>`).join('');
  const max = Math.max(...cat.standaardlengtes);
  const t = res.zaagplan.totaal;
  const pct = (x) => (t.gekochtM > 0 ? `${((x / t.gekochtM) * 100).toFixed(1).replace('.', ',')}%` : '—');
  const plan = res.zaagplan.secties.map((s) => `
    <h3>${esc(doorsnede(s.doorsnede))} · ${esc(kort(cat.naamGroep(s.groep)))} — ${s.inkoop.length ? s.inkoop.map((i) => `${i.aantal}× ${m(i.lengte)}${i.kort ? ' (kortregel)' : ''}`).join(' + ') : 'alles uit eigen voorraad'} <small>(benutting ${Math.round(s.benutting * 100)}%)</small></h3>
    ${s.planken.map((p) => `<div class="plank"><div class="stok${p.voorraad ? ' voorraad' : ''}" style="width:${(p.lengte / max) * 78}%">${p.stukken.map((st) => stukHtml(st, p)).join('')}</div>
      <span class="label${p.restBruikbaar ? ' bruikbaar' : ''}">${p.voorraad ? 'eigen reststuk ' : ''}${m(p.lengte)} · rest ${Math.round(p.rest)} mm ${p.rest < 1 ? '' : p.restBruikbaar ? '→ bewaren' : '→ afval'}</span></div>`).join('')}`).join('');
  const resten = reststukken(res);
  const platen = res.zaagplan.platen.map((p) => p.fout ? `<tr><td colspan="4"><strong>Past op geen standaardplaat:</strong> pos ${p.stukken[0].pos} (${Math.round(p.stukken[0].b)} × ${Math.round(p.stukken[0].l)})</td></tr>` :
    `<tr><td>${esc(cat.plaat(p.soort)?.naam_nl ?? p.soort)} ${p.dikte} × ${p.formaat.b} × ${p.formaat.l}</td><td class="n">${p.aantal}×</td><td>${p.stroken.map((st) => st.stukken.map((x) => `${x.pos}: ${Math.round(x.b)}×${Math.round(x.l)}`).join(' + ')).join('<br>')}${p.perPlaat > 1 ? `<br><small>${p.perPlaat} stroken van ${Math.round(p.strookBreedte)} mm per plaat</small>` : p.strookBreedte < p.formaat.b ? `<br><small>op breedte zagen: ${Math.round(p.strookBreedte)} mm</small>` : ''}</td><td class="n">${nl(p.restM2.toFixed(2))} m²</td></tr>`).join('');
  return `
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

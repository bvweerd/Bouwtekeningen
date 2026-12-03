// Tab Montage: montagestappen, sterkte en de uitleg en uitkomst van de automatische controle. Zuiver: res → html.
import { esc } from '../opmaak.js';

/** Wat de automatische controle (controle.js) naloopt, in gewone taal. */
const CONTROLEREGELS = [
  'Onderdelen mogen elkaar niet doordringen (3D-botsingstest).',
  'Elke bout moet over zijn hele lengte door hout gaan; boutgaten ≥ 2·d van de zijkant en ≥ 4·d van de kopse kant.',
  'Elke schroef moet in hout beginnen en met de punt in het tweede onderdeel eindigen, zonder uit te steken.',
  'Alle onderdelen vormen één geheel.',
  'Kantelen bij 100 kg op het uiteinde, en gewicht.',
];

const nl1 = (x) => x.toFixed(1).replace('.', ',');

function sterkteHtml(st) {
  if (!st.length) return '';
  return `<h2>Sterkte</h2>
    <p class="hint" style="color:var(--zacht)">Vereenvoudigde berekening: E = 9 000 N/mm², toelaatbare buigspanning 12 N/mm² (incl. veiligheid), belasting × 1,5. Doorbuiging comfortgrens L/200 (overspanning) en L/100 (uitkraging).</p>
    <div class="tabelwrap"><table><thead><tr><th>Situatie</th><th class="n">Overspanning</th><th class="n">Last</th><th class="n">Doorbuiging</th><th class="n">Spanning</th><th></th></tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(r.naam)}</td><td class="n">${Math.round(r.L)} mm${r.soort === 'uitkraging' ? ' (uitkraging)' : ''}</td><td class="n">${Math.round(r.P / 10)} kg</td><td class="n">${nl1(r.doorbuiging)} / ${nl1(r.max)} mm</td><td class="n">${nl1(r.sigma)} / ${r.fmd} N/mm²</td><td>${r.sigma > r.fmd ? '❌ te zwak' : r.doorbuiging > r.max ? '⚠️ verend' : '✅'}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function scharnierHtml(st) {
  if (!st?.length) return '';
  return `<h2>Scharnieren (uitzakken)</h2>
    <p class="hint" style="color:var(--zacht)">Het blad hangt aan het bovenste scharnier: trekkracht = (1,35 × eigen gewicht × afstand zwaartepunt + 1,5 × last aan de vrije hoek × breedte) / afstand tussen de scharnieren, getoetst aan het uittrekken van de scharnierschroeven (± 3 N/mm² × Ø × lengte per schroef). Last aan de vrije hoek: gebouwdeur 40 kg (iemand hangt aan de open deur), meubeldeur 10 kg, raam geen.</p>
    <div class="tabelwrap"><table><thead><tr><th>Blad</th><th class="n">Gewicht</th><th class="n">Breedte</th><th class="n">Scharnieren h.o.h.</th><th class="n">Last vrije hoek</th><th class="n">Trekkracht / houdt</th><th></th></tr></thead><tbody>
    ${st.map((r) => `<tr><td>${esc(r.naam)}</td><td class="n">${Math.round(r.kg)} kg</td><td class="n">${Math.round(r.breed)} mm</td><td class="n">${Math.round(r.a)} mm</td><td class="n">${Math.round(r.extra / 10)} kg</td><td class="n">${Math.round(r.H)} / ${Math.round(r.Rd)} N (${esc(r.schroeven)})</td><td>${r.ok ? '✅' : '❌ zakt uit'}</td></tr>`).join('')}
    </tbody></table></div>`;
}

export function montageHtml(res, { ontwerp }) {
  const c = res.controle;
  return `<h2>Montagestappen – ${esc(ontwerp.naam)}</h2><ol class="stappen">${res.model.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${sterkteHtml(res.model.sterkte ?? [])}
    ${scharnierHtml(res.model.scharnierToets)}
    <h2>Automatische controle</h2>
    <p>Bij elke wijziging worden ${c.telling.delen} onderdelen, ${c.telling.bouten} bouten en ${c.telling.schroeven} schroeven nagelopen:</p>
    <ul class="stappen">
      ${CONTROLEREGELS.map((r) => `<li>${r}</li>`).join('\n      ')}
    </ul>
    <p>${c.meldingen.length ? c.meldingen.map((m) => `<div class="melding ${m.type === 'fout' ? 'fout' : 'letop'}">${esc(m.tekst)}</div>`).join('') : '<div class="melding ok">Geen problemen gevonden.</div>'}</p>`;
}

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

export function montageHtml(res, { ontwerp }) {
  const c = res.controle;
  return `<h2>Montagestappen – ${esc(ontwerp.naam)}</h2><ol class="stappen">${res.model.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${sterkteHtml(res.model.sterkte ?? [])}
    <h2>Automatische controle</h2>
    <p>Bij elke wijziging worden ${c.telling.delen} onderdelen, ${c.telling.bouten} bouten en ${c.telling.schroeven} schroeven nagelopen:</p>
    <ul class="stappen">
      ${CONTROLEREGELS.map((r) => `<li>${r}</li>`).join('\n      ')}
    </ul>
    <p>${c.meldingen.length ? c.meldingen.map((m) => `<div class="melding ${m.type === 'fout' ? 'fout' : 'letop'}">${esc(m.tekst)}</div>`).join('') : '<div class="melding ok">Geen problemen gevonden.</div>'}</p>`;
}

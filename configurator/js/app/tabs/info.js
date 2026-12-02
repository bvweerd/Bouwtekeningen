// Zijbalk onder het formulier: kerngegevens, samenvatting van de controle en de meldingen; plus de
// melding over de 3D-weergave. Zuivere functies res → html.
import { esc, kr } from '../opmaak.js';

export function infoHtml(res) {
  return `<dl>${res.model.info.map((i) => `<dt>${esc(i.label)}</dt><dd>${esc(i.waarde)}</dd>`).join('')}
    <dt>Hout</dt><dd>${kr(res.kosten.hout)}</dd><dt>Bevestiging</dt><dd>${kr(res.kosten.bevestiging)}</dd><dt>Afwerking</dt><dd>${kr(res.kosten.afwerking)}</dd></dl>`;
}

export function controleHtml(res) {
  const c = res.controle, nFout = c.meldingen.filter((m) => m.type === 'fout').length;
  return `<div class="melding ${nFout ? 'fout' : 'ok'}"><strong>Controle:</strong> ${c.telling.delen} onderdelen, ${c.telling.bouten} bouten en ${c.telling.schroeven} schroeven nagelopen op overlap, uitstekende of missende schroeven, randafstand en samenhang – ${nFout ? `${nFout} probleem/problemen (zie hieronder)` : 'geen problemen gevonden'}.</div>`;
}

const KLASSE = { fout: 'fout', 'let op': 'letop', info: 'info' };
const KOP = { fout: 'Fout', 'let op': 'Let op' };

export function meldingenHtml(res) {
  return res.model.meldingen.map((x) => `<div class="melding ${KLASSE[x.type] ?? 'info'}"><strong>${esc(KOP[x.type] ?? 'Info')}:</strong> ${esc(x.tekst)}</div>`).join('');
}

/**
 * Melding over de 3D-weergave: geel als een instelling is aangepast, rood als het ontwerp niet te bouwen is
 * (er staat dan nog het laatste geldige ontwerp). null als er niets te melden is.
 * @returns {{ klasse: string, html: string } | null}
 */
export function afgekeurd(res) {
  if (res.model.delen.length) {
    const aan = res.model.aanpassingen ?? [];
    return aan.length ? { klasse: 'afgekeurd aangepast', html: `<strong>Instelling aangepast</strong><br>${aan.map(esc).join('<br>')}` } : null;
  }
  const fouten = res.model.meldingen.filter((m) => m.type === 'fout').map((m) => esc(m.tekst));
  return { klasse: 'afgekeurd', html: `<strong>Deze instellingen zijn niet te bouwen</strong>${fouten.length ? `<br>${fouten.join('<br>')}` : ''}<br><small>Je ziet nog het laatste geldige ontwerp.</small>` };
}

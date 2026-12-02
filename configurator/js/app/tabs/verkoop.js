// Tab Verkoop (alleen in beheermodus): adviesprijs, prijsopbouw en tijdschatting. Zuiver: res → html.
import { esc, nl, kr } from '../opmaak.js';
import { restwaarde } from '../afgeleid.js';

/** Minuten als "u:mm". @param {number} min */
const uren = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;

export function verkoopHtml(res) {
  const v = res.verkoop;
  const rest = restwaarde(res);
  return `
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
      ${rest > 1 ? `<tr><td><small>Waarvan in bruikbare reststukken (blijven van jou)</small></td><td class="n"><small>${kr(rest)}</small></td></tr>` : ''}
    </tbody></table></div>
    <h2>Tijdschatting</h2>
    <div class="tabelwrap"><table><thead><tr><th>Werk</th><th class="n">Tijd</th></tr></thead><tbody>
      ${v.tijd.regels.map((r) => `<tr><td>${esc(r.label)}</td><td class="n">${uren(r.min)}</td></tr>`).join('')}
      <tr class="som"><td>Totaal${v.instellingen.efficientie !== 100 ? ` bij werktempo ${v.instellingen.efficientie}%` : ''}</td><td class="n">${uren(v.uren * 60)}</td></tr>
    </tbody></table></div>
    <h2>Goed om te weten</h2>
    <ul class="stappen">
      <li>Een zelfgemaakt meubel van 45 mm massief hout is steviger dan de meeste bouwpakketten. Je kunt dus boven de winkelprijs zitten, zeker op lokale markten of via Blocket/Facebook Marketplace.</li>
      <li>Hobbymatig verkopen in Zweden: de winst (opbrengst min kosten) geef je op als <em>hobbyverksamhet</em> in je aangifte. Onder de omzetgrens (in 2025 120 000 kr per jaar) hoef je in de regel geen moms te rekenen. Controleer de actuele regels bij Skatteverket.</li>
      <li>De tijdschatting is een vuistregel. Houd bij je eerste projecten je echte uren bij en zet het werktempo bij <em>Verkoopinstellingen</em> goed.</li>
    </ul>`;
}

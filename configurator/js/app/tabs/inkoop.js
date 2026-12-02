// Tab Inkoop: hout, plaat, bevestigingsmiddelen, afwerking en totaal. Zuiver: res → html.
import { esc, nl, m, kort, kr, doorsnede } from '../opmaak.js';

export function inkoopHtml(res, { cat }) {
  const hout = [];
  for (const s of res.zaagplan.secties) for (const i of s.inkoop)
    hout.push(`<tr><td>${esc(doorsnede(s.doorsnede))} ${esc(kort(cat.naamGroep(s.groep)))}<br><small>${esc(cat.groep(s.groep)?.naam_sv ?? '')} · ${esc(cat.bron(s.groep))}</small></td><td class="n">${i.aantal}×</td><td class="n">${m(i.lengte)}${i.kort ? '<br><small>kortregel</small>' : ''}</td><td class="n">${nl(i.prijsPerM)} kr/m</td><td class="n">${kr(i.aantal * i.lengte / 1000 * i.prijsPerM)}</td></tr>`);
  for (const p of res.zaagplan.platen.filter((x) => !x.fout))
    hout.push(`<tr><td>${esc(cat.plaat(p.soort)?.naam_nl ?? p.soort)}<br><small>${esc(cat.plaat(p.soort)?.naam_sv ?? '')} · ${esc(cat.bron(p.soort))}</small></td><td class="n">${p.aantal}×</td><td class="n">${p.dikte} × ${p.formaat?.b} × ${p.formaat?.l}</td><td class="n"></td><td class="n">${kr(p.prijs)}</td></tr>`);
  const bev = res.bevestiging.map((b) => `<tr><td>${esc(b.naam)}${b.sv ? ` <small>(${esc(b.sv)})</small>` : ''}<br><small>${esc(b.toelichting)}</small></td><td>${esc(kort(b.mat))}</td><td class="n">${b.aantal}</td><td class="n">${esc(b.kopen)}</td><td class="n">${kr(b.prijs)}</td></tr>`).join('');
  const afw = res.afwerking.regels.map((a) => `<tr><td>${esc(a.naam)}<br><small>${esc(a.toelichting)}</small></td><td class="n">${esc(a.aantal)}</td><td class="n">${esc(a.kopen)}</td><td class="n">${kr(a.prijs)}</td></tr>`).join('');
  const k = res.kosten;
  return `
    <h2>Hout</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Aantal</th><th class="n">Lengte / maat</th><th class="n">Prijs</th><th class="n">Totaal</th></tr></thead><tbody>${hout.join('')}<tr class="som"><td colspan="4">Subtotaal hout</td><td class="n">${kr(k.hout)}</td></tr></tbody></table></div>
    <h2>Bevestigingsmiddelen</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th>Materiaal</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${bev}<tr class="som"><td colspan="4">Subtotaal bevestiging</td><td class="n">${kr(k.bevestiging)}</td></tr></tbody></table></div>
    <h2>Afwerking</h2><div class="tabelwrap"><table><thead><tr><th>Artikel</th><th class="n">Nodig</th><th class="n">Kopen</th><th class="n">Totaal</th></tr></thead><tbody>${afw}<tr class="som"><td colspan="3">Subtotaal afwerking</td><td class="n">${kr(k.afwerking)}</td></tr></tbody></table></div>
    <h2>Totaal</h2><div class="tabelwrap"><table><tbody>
      <tr><td>Hout en plaatmateriaal</td><td class="n">${kr(k.hout)}</td></tr><tr><td>Bevestigingsmiddelen</td><td class="n">${kr(k.bevestiging)}</td></tr>
      <tr><td>Afwerking + schuurpapier</td><td class="n">${kr(k.afwerking)}</td></tr><tr class="som"><td>Totaal (indicatief)</td><td class="n">${kr(k.totaal)}</td></tr><tr><td>Geschat totaalgewicht (hout, zonder kussens)</td><td class="n">ca. ${Math.round(res.gewicht)} kg</td></tr></tbody></table></div>`;
}

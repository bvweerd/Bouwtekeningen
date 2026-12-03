// Isolatiewaarde (U, W/m²K) van ramen, deuren en kozijnen – vereenvoudigd volgens EN ISO 10077-1:
//   U = Σ(A·U) + Σ(l·ψ)) / A_totaal, per laag U = 1 / (Rsi + Rse + Σ d/λ).
// Hout rekent recht door de dikte; de 2D-warmtestroom om de hoeken (EN ISO 10077-2) als toeslag: × 1,1 (kozijn),
// × 1,15 (raamhout, deurraamwerk). Waarden zijn een schatting, geen gemeten of gecertificeerde U-waarde.

/** λ in W/mK. */
export const LAMBDA = { hout: 0.13, multiplex: 0.13, hardboard: 0.14, pir: 0.022, eps: 0.037, pu: 0.03 };
const RS = 0.17;                // Rsi 0,13 + Rse 0,04
export const BBR_U = 1.2;       // Zweedse eis voor ramen en deuren (verwarmde ruimtes)
export const PSI = { glasrand: 0.06, kier: 0.05 };   // W/mK: aluminium afstandhouder; kier blad–kozijn met tochtstrip

/** U van een opbouw: lagen [dikte mm, λ] of {R} (luchtspouw). */
export function uLagen(lagen) {
  return 1 / (RS + lagen.reduce((t, l) => t + (Array.isArray(l) ? l[0] / 1000 / l[1] : l.R), 0));
}
/** Uf van massief hout over een warmteweg van d mm, met toeslag voor de 2D-warmtestroom. */
export const uHout = (d, toeslag = 1.15) => toeslag * uLagen([[d, LAMBDA.hout]]);

/**
 * Gewogen U uit vlakken [{naam, A (m²), U}] en randen [{l (m), psi}]: geeft {U, delen} terug.
 * @param {{naam: string, A: number, U: number}[]} vlakken
 * @param {{l: number, psi: number}[]} randen
 */
export function uGewogen(vlakken, randen = []) {
  const A = vlakken.reduce((t, v) => t + v.A, 0);
  const H = vlakken.reduce((t, v) => t + v.A * v.U, 0) + randen.reduce((t, r) => t + r.l * r.psi, 0);
  return { U: H / A, A, vlakken };
}

export const nlU = (u) => u.toFixed(u < 1 ? 2 : 1).replace('.', ',');

/** Info + melding: U-waarde van een raam of deur, met de onderdelen erbij. */
export function meldU(b, { wat, U, delen, verwarmd = true }) {
  const label = `U-waarde ${wat} (schatting)`;
  if (b.info.some((i) => i.label === label)) return;                // ingebouwd: meerdere ramen, één regel
  b.infoRegel(label, `${nlU(U)} W/m²K – ${delen.map(([n, u]) => `${n} ${nlU(u)}`).join(' · ')}`);
  if (verwarmd && U > BBR_U) b.melding('info', `Isolatie: ${wat} haalt U ≈ ${nlU(U)} W/m²K; de Zweedse eis (BBR) voor verwarmde ruimtes is ≤ ${nlU(BBR_U)}. Voor een onverwarmde schuur of berging maakt dat niet uit.`, 'isolatie');
}

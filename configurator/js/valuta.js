// Bedragen tonen in kronen of euro. Alle prijzen in de catalogus zijn in SEK (incl. moms);
// euro wordt omgerekend met een instelbare, indicatieve wisselkoers.
export const STANDAARD_KOERS = 11.0;          // SEK per EUR (indicatief, december 2026 – pas aan in de UI)
let valuta = 'SEK', koers = STANDAARD_KOERS;

export function zetValuta(v, k) { valuta = v === 'EUR' ? 'EUR' : 'SEK'; if (k > 0) koers = k; }
export const huidigeValuta = () => ({ valuta, koers });

/** Bedrag (in SEK) als tekst in de gekozen valuta. */
export function geld(sek) {
  if (valuta === 'EUR') {
    const e = sek / koers;
    return `€ ${e.toLocaleString('nl-NL', { minimumFractionDigits: Math.abs(e) < 100 ? 2 : 0, maximumFractionDigits: Math.abs(e) < 100 ? 2 : 0 })}`;
  }
  return `${Math.round(sek).toLocaleString('sv-SE')} kr`;
}

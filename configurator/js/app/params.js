// Instellingen van een ontwerp als URL-parameters ("lengte=1800&poten=4"), in beide richtingen.
// Zuiver (geen DOM): gedeeld door de configurator en de tools.

/**
 * Leest de URL-parameters van een ontwerp. Onbekende parameters vallen weg; getallen en vinkjes krijgen
 * hun type (vink: "1" = aan).
 * @param {{ parameters: { id: string, type: string }[] }} ontwerp
 * @param {string | URLSearchParams} [query]
 * @returns {Record<string, any>}
 */
export function leesParams(ontwerp, query = '') {
  const p = {};
  const q = query instanceof URLSearchParams ? query : new URLSearchParams(query.replace(/^\?/, ''));
  for (const [k, v] of q) {
    const def = ontwerp.parameters.find((x) => x.id === k);
    if (!def) continue;
    p[k] = def.type === 'getal' ? Number(v) : def.type === 'vink' ? v === '1' : v;
  }
  return p;
}

/**
 * Schrijft de instellingen die afwijken van de standaard als query ("" als alles standaard is).
 * @param {Record<string, any>} params
 * @param {Record<string, any>} standaard
 */
export function schrijfParams(params, standaard) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== standaard[k]) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  return q.toString();
}

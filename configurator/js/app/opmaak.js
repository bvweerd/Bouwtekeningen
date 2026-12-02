// Opmaakhulpjes voor de HTML van de configurator (zuiver, geen DOM).
export { geld as kr } from '../valuta.js';

/** HTML-escape. @param {any} s */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Decimale komma. @param {number|string} x */
export const nl = (x) => String(x).replace('.', ',');
/** Millimeters als meters ("2,4 m"). @param {number} mm */
export const m = (mm) => `${nl(mm / 1000)} m`;
/** Eerste deel van een naam, tot de eerste komma of het eerste haakje. @param {string} s */
export const kort = (s) => String(s).split(/[,(]/)[0].trim();
/** "45x95" → "45 × 95". @param {string} d */
export const doorsnede = (d) => d.replace('x', ' × ');

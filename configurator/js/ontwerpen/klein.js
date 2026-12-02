// Kleine ontwerpen: kapstok, snijplankrek, dienblad, hoofdeinde, ski-rek,
// laarzen-/handschoendroogrek, gereedschapswand, adventskandelaar, kerststal,
// midzomerstang. Wandmodellen: muur op y = 0, het meubel steekt uit naar −y.
import { binnen } from '../kern/geo.js';
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';

const plankjes = (a0, a1, w, g) => {                    // verdeel a0..a1 over planken van max. w breed
  const n = Math.max(1, Math.ceil((a1 - a0 + g) / (w + g) - 1e-6)), b = (a1 - a0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => [a0 + i * (b + g), a0 + i * (b + g) + b]);
};
const rip = (b, w) => (b < w - 0.01 ? b : undefined);
const kies = (id, label, std, opties, groep = 'Materiaal') => ({ id, label, groep, type: 'keuze', standaard: std, opties: opties.map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) });
const getal = (id, label, min, max, std, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard: std, ...extra });
const afw = (std = 'mobelolja') => ({ id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: std });

// ===================================================================== kapstok
export const kapstok = { // #55
  id: 'kapstok', naam: 'Kapstok met hoedenplank', sv: 'Hatthylla med krokar', categorie: 'Opbergen', buiten: false,
  beschrijving: 'Wandkapstok: hangplank met haken en daarboven een hoedenplank op driehoekige consoles.',
  parameters: [getal('lengte', 'Lengte', 500, 2000, 1000), { id: 'haken', label: 'Aantal haken', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 6 }, afw()],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, zh = 1600, hp = 118, t = 21, zt = zh + hp;
    b.blok({ naam: 'Hangplank', doorsnede: '21x118', min: [-L / 2, -t, zh], max: [L / 2, 0, zt], opmerking: 'randen afronden' });
    // hoedenplank: twee planken 21×118, over de hangplank heen
    const D = 2 * 118 + 3;
    for (const [y0, y1] of [[-D, -D + 118], [-118, 0]]) {
      b.blok({ naam: 'Hoedenplank', doorsnede: '21x118', min: [-L / 2 - 20, y0, zt], max: [L / 2 + 20, y1, zt + t], opmerking: 'voorkant afronden' });
    }
    const nc = L > 1200 ? 3 : 2, k = hp;                 // console even hoog als de hangplank
    const xs = Array.from({ length: nc }, (_, i) => -L / 2 + 80 + (i * (L - 160)) / (nc - 1));
    for (const x of xs) {
      const x0 = x - t / 2;
      // console reikt tot onder de voorste hoedenplank (anders ligt die los)
      const kh = D - t - 10, hyp = Math.hypot(kh, k), a1 = Math.atan2(k, kh) * 180 / Math.PI;
      b.deel({ naam: 'Console', doorsnede: '21x118', poly: [[x0, -t, zt], [x0, -t - kh, zt], [x0, -t, zt - k]], n: [1, 0, 0], as: norm([0, -kh, -k]), lengte: hyp, hoekA: +a1.toFixed(1), hoekB: +(90 - a1).toFixed(1), opmerking: 'driehoek uit 21×118, schuine kant afronden', rip: Math.round(kh * k / hyp) });
      b.schroef({ paar: true, pos: [x, 0, zt - 40], dir: [0, -1, 0], door: t, ontvang: 100, inslag: 30, type: 'traskruv', label: 'hangplank–console (van achteren, + lijm)' });
      for (const y of [-t - 25, -t - 60]) b.schroef({ vanAchter: true, pos: [x, y, zt + t], dir: [0, 0, -1], door: t, ontvang: 40, inslag: 20, type: 'traskruv', label: 'hoedenplank–console' });
      // voorste hoedenplank: van onderaf schuin door de console (dik genoeg: ≥ 25 mm hout)
      const diep = (y) => k * (1 - (-t - y) / kh);
      for (const y of [-t - kh * (1 - 28 / k), -D + 118 - 25]) b.schroef({ pos: [x, y, zt - diep(y)], dir: [0, 0, 1], door: diep(y), ontvang: t, inslag: 15, type: 'traskruv', label: 'console–voorste hoedenplank (van onderaf)' });
      b.lijmen(2);
    }
    for (const x of [-L / 2 + 60, 0, L / 2 - 60]) b.schroef({ vanAchter: true, pos: [x, -t / 2, zt + t], dir: [0, 0, -1], door: t, ontvang: hp, inslag: 30, type: 'traskruv', label: 'hoedenplank–hangplank' });
    for (let i = 0; i < p.haken; i++) {           // haken zichtbaar in 3D (niet in de stuklijst), niet op een console
      let x = -L / 2 + (L / p.haken) * (i + 0.5);
      const c = xs.find((q) => Math.abs(q - x) < 30);
      if (c !== undefined) {
        const opz = Math.min(30, L / p.haken / 2 - 8);           // niet verder dan halverwege de buurhaak
        x = c + (x >= c ? opz : -opz);
      }
      x = Math.max(-L / 2 + 12, Math.min(L / 2 - 12, x));
      b.beslag({ id: 'krok', pos: [x, -21, zh + 65], n: [0, -1, 0], as: [0, 0, 1], maat: [50, 14, 3], kleur: '#2a2a2a', label: 'kapstokhaak', toelichting: `om de ${Math.round(L / p.haken)} mm op de hangplank` });
    }
    b.buiging({ naam: 'Hoedenplank (tassen, mutsen 10 kg)', L: (L - 160) / (nc - 1), t, w: 118, n: 2, P: 100 });
    b.melding('info', 'Ophangen: hangplank met 3–4 pluggen en schroeven (6 × 60) in de muur, bovenkant hoedenplank op ± 1,75 m.');
    b.maat('voor', [-L / 2 - 20, 0, zt + t], [L / 2 + 20, 0, zt + t], 'h', 'boven', 0);
    b.maat('zij', [0, -D, zt + t], [0, 0, zt + t], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, zh], [-L / 2, 0, zt + t], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${L + 40} × ${D} × ${hp + t} mm, ${p.haken} haken`);
    b.stap('Zaag hangplank, hoedenplanken en consoles (driehoek, 45°). Rond de zichtkanten af en schuur (K120 → K180).');
    b.stap('Lijm en schroef de consoles van achteren door de hangplank; schroef de hoedenplanken erop.');
    b.stap('Werk af, monteer de haken en hang de kapstok waterpas op.');
  },
};

// ===================================================================== snijplankrek
export const snijplankrek = { // #66
  id: 'snijplankrek', naam: 'Snijplank-/pannendekselrek', sv: 'Skärbräda- och lockställ', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Rekje voor op het aanrecht of in een kastje: rechtopstaande schotjes op een voetplank.',
  parameters: [{ id: 'vakken', label: 'Aantal vakken', groep: 'Afmetingen', type: 'getal', min: 2, max: 8, stap: 1, standaard: 4 }, getal('vak', 'Breedte vak', 25, 80, 40, { hint: 'snijplanken ± 30, deksels ± 50' }), afw()],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const n = p.vakken, v = p.vak, ts = 15, D = 118;
    const L = n * v + (n + 1) * ts;
    b.blok({ naam: 'Voetplank', doorsnede: '21x118', min: [-L / 2, -D / 2, 0], max: [L / 2, D / 2, 21], opmerking: 'randen afronden, viltjes eronder' });
    for (let i = 0; i <= n; i++) {
      const x0 = -L / 2 + i * (v + ts);
      const hoog = i === 0 || i === n;
      b.blok({ naam: hoog ? 'Eindschot' : 'Schot', doorsnede: '15x95', min: [x0, -47.5, 21], max: [x0 + ts, 47.5, 21 + (hoog ? 160 : 120)], opmerking: 'bovenhoeken afronden' });
      b.schroef({ paar: true, pos: [x0 + ts / 2, 0, 0], dir: [0, 0, 1], door: 21, ontvang: 95, inslag: 20, type: 'traskruv', label: 'voetplank–schot (van onderaf, + lijm)' });
      b.lijmen(1);
    }
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, 181], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${L} × ${D} × 181 mm, ${n} vakken van ${v} mm`);
    b.stap('Zaag voetplank en schotten; rond de bovenhoeken van de schotten af (R 20) en schuur alles glad.');
    b.stap('Teken de schotten af op de voetplank, lijm ze en schroef van onderaf (voorboren, koppen verzinken).');
    b.stap('Werk af met spijsolie of houtolie (voedselveilig) en plak viltjes onder de voetplank.');
  },
};

// ===================================================================== dienblad
export const dienblad = { // #69
  id: 'dienblad', naam: 'Dienblad met handgrepen', sv: 'Serveringsbricka', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Dienblad met bodem van verlijmde latten, lage zijranden en hogere kopse kanten met een greepgat.',
  parameters: [getal('lengte', 'Lengte', 300, 700, 500), getal('breedte', 'Breedte', 200, 450, 330), afw()],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, W = p.breedte, tk = 15;
    // kopse kanten (hoog, greepgat) en zijranden (laag)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - tk : -L / 2;
      b.blok({ naam: 'Kopstuk met greep', doorsnede: '15x95', min: [x0, -W / 2, 0], max: [x0 + tk, W / 2, 95], opmerking: 'greepgat 25 × 110 mm (2 gaten Ø25 + decoupeerzaag), bovenkant afronden', rip: undefined });
      for (const dy of [-35, 35]) b.gat({ pos: [s > 0 ? L / 2 : -L / 2, dy, 65], dir: [-s, 0, 0], d: 25, L: tk, label: 'greepgat (2× Ø25, ertussen uitzagen)' });
      const y0 = s > 0 ? W / 2 - tk : -W / 2;
      b.blok({ naam: 'Zijrand', doorsnede: '15x69', min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y0 + tk, 50], rip: 50, opmerking: 'gerept op 50 mm' });
      for (const sy of [1, -1]) for (const dz of [-8, 8]) b.gat({ pos: [s * (L / 2 - 4), sy * (W / 2 - tk / 2), 25 + dz], dir: [-s, 0, 0], d: 6, L: tk - 4 + 18, label: 'blinde deuvel Ø6 + lijm (kopstuk–zijrand)' });
    }
    // bodem: latten 15×69 in de lengte, ingelijmd tussen de randen
    for (const [y0, y1] of plankjes(-W / 2 + tk, W / 2 - tk, 69, 0)) {
      b.blok({ naam: 'Bodemlat', doorsnede: '15x69', verlijmd: true, min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y1, 15], rip: rip(y1 - y0, 69), ripSneden: 1 });
      for (const s of [1, -1]) b.gat({ pos: [s * (L / 2 - 4), (y0 + y1) / 2, 7.5], dir: [-s, 0, 0], d: 6, L: tk - 4 + 18, label: 'blinde deuvel Ø6 + lijm (kopstuk–bodem)' });
    }
    b.lijmen(6);
    b.maat('voor', [-L / 2, 0, 95], [L / 2, 0, 95], 'h', 'boven', 0);
    b.maat('zij', [0, -W / 2, 95], [0, W / 2, 95], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${L} × ${W} × 95 mm`);
    b.stap('Zaag kopstukken, zijranden (rippen op 50 mm) en bodemlatten. Boor in elk kopstuk twee gaten Ø25 en zaag het greepgat ertussen uit; schuur rond.');
    b.stap('Verlijm de bodemlatten tot een paneel en laat drogen; schuur vlak.');
    b.stap('Lijm en schroef de kopstukken en zijranden om de bodem (voorboren, koppen verzinken en stoppen).');
    b.stap('Werk af met voedselveilige olie of lak.');
  },
};

// ===================================================================== hoofdeinde
export const hoofdeinde = { // #72
  id: 'hoofdeinde', naam: 'Hoofdeinde (sänggavel)', sv: 'Sänggavel', categorie: 'Slaapkamer & kinderkamer', buiten: false,
  beschrijving: 'Los hoofdeinde dat tegen de muur achter het bed staat: twee staanders, verticale panelen en een afdekplank.',
  parameters: [getal('breedte', 'Breedte bed', 800, 2000, 1600, { hint: 'hoofdeinde wordt 100 mm breder' }), getal('hoogte', 'Hoogte', 900, 1400, 1100), kies('paneel', 'Panelen', '21x95', ['21x95', '21x118']), afw()],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = p.breedte + 100, H = p.hoogte, X = B / 2, { w: wp } = parseMaat(p.paneel);
    for (const s of [1, -1]) b.blok({ naam: 'Staander', doorsnede: '45x70', min: [s > 0 ? X - 45 : -X, -70, 0], max: [s > 0 ? X : -X + 45, 0, H - 21] });
    const zr = [250, H - 21 - 70];
    for (const z of zr) {
      b.blok({ naam: 'Regel', doorsnede: '45x70', min: [-X + 45, -45, z], max: [X - 45, 0, z + 70] });
      for (const s of [1, -1]) b.schroef({ paar: true, pos: [s * X, -22.5, z + 35], dir: [-s, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'staander–regel' });
    }
    for (const [x0, x1] of plankjes(-X + 45, X - 45, wp, 3)) {
      b.blok({ naam: 'Paneel', doorsnede: p.paneel, min: [x0, -45 - 21, 200], max: [x1, -45, H - 21], rip: rip(x1 - x0, wp), ripSneden: 1, opmerking: 'randen licht afgeschuind' });
      for (const z of zr) b.schroef({ paar: true, vanAchter: true, pos: [(x0 + x1) / 2, -66, z + 35], dir: [0, 1, 0], door: 21, ontvang: 45, inslag: 25, type: 'traskruv', label: 'paneel–regel (verzinken, stoppen)' });
    }
    b.blok({ naam: 'Afdekplank', doorsnede: '21x118', min: [-X - 15, -100, H - 21], max: [X + 15, 18, H], opmerking: 'voorkant en hoeken afronden' });
    { const n = Math.max(2, Math.ceil((2 * X - 90) / 400) + 1); for (let i = 0; i < n; i++) b.schroef({ paar: true, vanAchter: true, pos: [-X + 45 + 25 + (i * (2 * X - 140)) / (n - 1), -22.5, H], dir: [0, 0, -1], door: 21, ontvang: 70, inslag: 15, type: 'traskruv', label: 'afdekplank–regel' }); }
    b.muuranker({ kant: 1, toelichting: 'hoofdeinde aan de muur (kantelen)' });
    b.maat('voor', [-X - 15, 0, H], [X + 15, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${B + 30} × 118 × ${H} mm`);
    b.stap('Zaag staanders, regels, panelen en afdekplank. Schuin de randen van de panelen licht af (schaafje of schuurblok) voor een V-groef.');
    b.stap('Schroef de regels tussen de staanders, controleer haaksheid en schroef de panelen erop (3 mm spleet).');
    b.stap('Schroef de afdekplank erop, werk af en zet het hoofdeinde met 2 hoekijzers aan de muur.');
  },
};

// ===================================================================== ski-/sleerek
export const skirek = { // #84
  id: 'skirek', naam: 'Ski- en stokkenrek (wand)', sv: 'Skidställ för vägg', categorie: 'Opbergen', buiten: true,
  beschrijving: 'Wandrek voor ski\'s: paren pennen waartussen de ski\'s (punt omhoog) hangen, met een stokkenplank eronder. Ook voor de schuur of carport.',
  parameters: [{ id: 'paren', label: 'Paar ski\'s', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 4 }, getal('gleuf', 'Ruimte tussen de pennen', 40, 90, 60, { hint: 'langlauf ± 50, alpine ± 80' }), afw('traolja')],
  groepen: () => ['tryckimpregnerat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const n = p.paren, g = p.gleuf, a = g + 45 + 110;      // h.o.h. per paar (pen + gleuf + ruimte voor de binding)
    const L = n * a + 60, zl = 1500;
    b.blok({ naam: 'Muurregel', doorsnede: '45x95', afschuin: { richting: [0, 0, -1], maat: 25 },  min: [-L / 2, -45, zl], max: [L / 2, 0, zl + 95], opmerking: 'uiteinden schuin afzagen' });
    for (let i = 0; i < n; i++) {
      const xc = -L / 2 + 30 + a / 2 + i * a;
      for (const s of [1, -1]) {
        const x0 = s > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.blok({ naam: 'Pen', doorsnede: '45x45', min: [x0, -45 - 180, zl + 25], max: [x0 + 45, -45, zl + 70], opmerking: 'voorkant afronden, bovenkant 5° aflopend naar de muur' });
        b.schroef({ paar: true, pos: [x0 + 22.5, 0, zl + 47.5], dir: [0, -1, 0], door: 45, ontvang: 180, inslag: 80, type: 'konstruktionsskruv6', label: 'muurregel–pen (van achteren, + lijm)' });
      }
    }
    // stokkenplank met gaten, lager
    const zs = 900;
    b.blok({ naam: 'Stokkenregel', doorsnede: '45x95', min: [-L / 2, -45, zs], max: [L / 2, 0, zs + 95] });
    b.blok({ naam: 'Stokkenplank', doorsnede: '28x120', groepen: ['trall', 'tryckimpregnerat'], min: [-L / 2 + 45, -120, zs + 95], max: [L / 2 - 45, 0, zs + 123], opmerking: `${2 * n} gaten Ø 30 voor de stokken` });
    for (const x of [-L / 2 + 100, 0, L / 2 - 100]) b.schroef({ pos: [x, -22, zs + 123], dir: [0, 0, -1], door: 28, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'stokkenplank–regel' });
    for (let i = 0; i < n; i++) for (const dx of [-20, 20]) b.gat({ pos: [-L / 2 + 30 + a / 2 + i * a + dx, -60, zs + 123], dir: [0, 0, -1], d: 30, L: 28, label: 'skistok' });
    // staande zijregels verbinden boven- en onderregel (één geheel, makkelijk op te hangen)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.blok({ naam: 'Zijregel', doorsnede: '45x45', min: [x0, -90, zs], max: [x0 + 45, -45, zl + 95] });
      for (const z of [zs + 47.5, zl + 47.5]) b.schroef({ pos: [x0 + 22.5, -90, z], dir: [0, 1, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'zijregel–muurregel' });
    }
    { const nh = Math.max(2, Math.ceil(L / 500)); for (let i = 0; i < nh; i++) b.hoekijzer({ c: [-L / 2 + 120 + (i * (L - 240)) / (nh - 1), -45, zs + 95], nA: [0, -1, 0], nB: [0, 0, -1], toelichting: 'stokkenplank ondersteunen' }); }
    b.buiging({ naam: 'Pen (ski\'s 4 kg)', L: 180, t: 45, w: 45, n: 1, P: 40 * 1.5, soort: 'uitkraging' });
    b.melding('info', 'Muurregels met pluggen/keilbouten in de muur (of op de stijlen van de schuur), om de ± 500 mm.');
    b.maat('voor', [-L / 2, 0, zl + 95], [L / 2, 0, zl + 95], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zl + 95], 'v', 'links', 0);
    b.infoRegel('Plaatsen', `${n} paar ski's, ${2 * n} stokken`);
    b.stap('Zaag muurregels, pennen en stokkenplank. Rond de voorkant van de pennen af; boor de gaten Ø30 in de stokkenplank.');
    b.stap('Schroef de pennen van achteren door de muurregel (lijm + 2 constructieschroeven), gleuf ' + g + ' mm.');
    b.stap('Hang de muurregels waterpas op; stokkenplank op de onderste regel met hoekijzers eronder.');
  },
};

// ===================================================================== laarzen-/handschoendroogrek
export const droogrek = { // #85
  id: 'droogrek', naam: 'Laarzen- en handschoendroogrek', sv: 'Torkställ för stövlar och vantar', categorie: 'Opbergen', buiten: false,
  beschrijving: 'Wandbord met schuin omhoog wijzende rondhouten pennen: onder voor laarzen (ondersteboven), boven voor wanten en mutsen. Bij de verwarming of in de bijkeuken.',
  parameters: [getal('lengte', 'Lengte', 400, 1600, 800), { id: 'pennen', label: 'Pennen per rij', groep: 'Afmetingen', type: 'getal', min: 2, max: 10, stap: 1, standaard: 5 }, afw()],
  groepen: () => ['planhyvlat', 'rundstav'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, n = p.pennen, z0 = 400, H = 600, a = rad(20);
    for (const [y0, y1] of [[-21, 0]]) {
      for (const [z1, z2] of plankjes(z0, z0 + H, 118, 3)) b.blok({ naam: 'Achterplank', doorsnede: '21x118', min: [-L / 2, y0, z1], max: [L / 2, y1, z2], rip: rip(z2 - z1, 118), ripSneden: 1 });
    }
    // twee draagregels achter (tegen de muur), hier: de planken zijn ermee verbonden
    for (const x of [-L / 2 + 60, L / 2 - 60]) {
      b.blok({ naam: 'Draagregel', doorsnede: '21x43', min: [x - 21.5, -21 - 21, z0], max: [x + 21.5, -21, z0 + H], opmerking: 'aan de voorkant, verbindt de planken' });
      for (const [z1, z2] of plankjes(z0, z0 + H, 118, 3)) b.schroef({ pos: [x, -42, (z1 + z2) / 2], dir: [0, 1, 0], door: 21, ontvang: 21, inslag: 15, type: 'traskruv', label: 'draagregel–plank' });
    }
    const pen = (x, z, len) => {
      const d = 27, dy = Math.cos(a), dz = Math.sin(a);
      const y0 = -21, P = (l, h) => [x - d / 2, y0 - l * dy, z + l * dz + h];
      b.deel({ naam: len > 200 ? 'Pen laarzen (rondhout Ø27)' : 'Pen wanten (rondhout Ø27)', doorsnede: '27x27', groepen: ['rundstav'], poly: [P(0, -d / 2), P(len, -d / 2 - 0), P(len, d / 2), P(0, d / 2)].map((q, i) => (i < 2 ? q : q)), n: [1, 0, 0], as: norm([0, -dy, dz]), lengte: len, hoekA: 20, opmerking: '15 mm diep in een gat Ø27 onder 20° gelijmd; uiteinde afronden' });
      b.lijmen(1);
      b.lijmLijn([x - d / 2, y0, z], [x + d / 2, y0, z]);   // pen in het gat gelijmd
    };
    const nMax = Math.max(1, Math.floor((L - 240) / 60) + 1);
    if (n > nMax) b.aangepast(`Maximaal ${nMax} pennen per rij bij ${L} mm (minstens 60 mm ertussen); ${nMax} gebruikt.`);
    const nP = Math.min(n, nMax);
    for (let i = 0; i < nP; i++) {
      const x = nP === 1 ? 0 : -L / 2 + 60 + 60 + (i * (L - 240)) / (nP - 1);
      pen(x, z0 + 130, 280);
      pen(x + (n > 1 ? 0 : 0), z0 + 450, 160);
    }
    b.melding('info', 'Boor de gaten Ø27 onder 20° (boormal: klosje met schuin gat). Pennen erin lijmen. Ophangen met 4 pluggen door de achterplanken.');
    b.maat('voor', [-L / 2, 0, z0 + H], [L / 2, 0, z0 + H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, z0], [-L / 2, 0, z0 + H], 'v', 'links', 0);
    b.infoRegel('Pennen', `${nP} voor laarzen (280 mm), ${nP} voor wanten (160 mm), 20° omhoog`);
    b.stap('Zaag achterplanken, draagregels en pennen (rondhout Ø27). Verbind de planken met de draagregels.');
    b.stap('Boor de gaten onder 20° en lijm de pennen erin; rond de uiteinden af.');
    b.stap('Werk af en hang het rek op, liefst boven of naast een radiator.');
  },
};

// ===================================================================== gereedschapswand
export const gereedschapswand = { // #79
  id: 'gereedschapswand', naam: 'Gereedschapswand (latwand)', sv: 'Verktygstavla av ribbor', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Wand van horizontale latten met spleten op staande regels: haken en houders schuif je overal tussen. Eenvoudiger alternatief voor french cleats.',
  parameters: [getal('breedte', 'Breedte', 600, 2400, 1200), getal('hoogte', 'Hoogte', 400, 1200, 800), getal('spleet', 'Spleet tussen de latten', 10, 25, 15, { hint: 'haken ± 15 mm' }), afw('geen')],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const B = p.breedte, H = p.hoogte, g = p.spleet, z0 = 900;
    const nR = Math.max(2, Math.ceil((B - 45) / 600) + 1);
    const xs = Array.from({ length: nR }, (_, i) => -B / 2 + 30 + (i * (B - 105)) / (nR - 1));
    for (const x0 of xs) b.blok({ naam: 'Staande regel', doorsnede: '45x45', min: [x0, -45, z0], max: [x0 + 45, 0, z0 + H] });
    const n = Math.max(2, Math.ceil((H + g) / (95 + g) - 1e-6)), w = (H - (n - 1) * g) / n;
    for (let i = 0; i < n; i++) {
      const z = z0 + i * (w + g);
      b.blok({ naam: 'Lat', doorsnede: '21x95', min: [-B / 2, -45 - 21, z], max: [B / 2, -45, z + w], rip: rip(w, 95), ripSneden: 1, opmerking: 'bovenkant licht afschuinen (haken haken beter)' });
      for (const x0 of xs) b.schroef({ vanAchter: true, pos: [x0 + 22.5, -66, z + w / 2], dir: [0, 1, 0], door: 21, ontvang: 45, inslag: 25, type: 'traskruv', label: 'lat–regel' });
    }
    b.artikel('verktygskrok', Math.round(B / 100), 'haken om tussen de latten te hangen');
    b.melding('info', 'Staande regels met pluggen in de muur (om de ± 400 mm). Spleet ' + g + ' mm: gebruik een afstandslatje bij het schroeven.');
    b.maat('voor', [-B / 2, 0, z0 + H], [B / 2, 0, z0 + H], 'h', 'boven', 0);
    b.maat('voor', [-B / 2, 0, z0], [-B / 2, 0, z0 + H], 'v', 'links', 0);
    b.infoRegel('Latten', `${n} × 21 × 95${w < 94.99 ? ` (gerept op ${Math.round(w)})` : ''}, spleet ${g} mm`);
    b.stap('Zaag regels en latten; schuin de bovenkant van elke lat licht af.');
    b.stap('Schroef de staande regels waterpas tegen de muur.');
    b.stap(`Schroef de latten van onder naar boven op de regels, met een afstandslatje van ${g} mm.`);
  },
};

// ===================================================================== adventskandelaar
export const adventskandelaar = { // #92
  id: 'adventskandelaar', naam: 'Adventskandelaar', sv: 'Adventsljusstake', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Houten blok voor vier adventskaarsen in metalen manchetten. Simpel, Scandinavisch.',
  parameters: [getal('lengte', 'Lengte', 300, 700, 450), kies('blok', 'Blok', '45x95', ['45x95', '45x145', '70x70']), afw()],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, { t, w } = parseMaat(p.blok);
    b.blok({ naam: 'Blok', doorsnede: p.blok, min: [-L / 2, -w / 2, 0], max: [L / 2, w / 2, t], opmerking: 'randen afronden, 4 gaten Ø 40 × 15 voor de manchetten' });
    const r = 24;
    for (let i = 0; i < 4; i++) {
      const x = -L / 2 + L / 8 + (i * L) / 4;
      const pts = Array.from({ length: 10 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 5), r * Math.sin((k * Math.PI) / 5), t]);
      b.bekleding({ naam: 'Kaars', poly: pts, n: [0, 0, 1], as: [1, 0, 0], t: 150 - i * 0, kleur: '#f4efe6' });
      b.beslag({ id: 'ljuskopp', pos: [x, 0, t - 1], n: [0, 0, 1], as: [1, 0, 0], maat: [52, 52, 2], kleur: '#8a8a8a', label: 'kaarsenmanchet', toelichting: 'metalen manchet, kaarsen staan nooit direct op het hout' });
    }
    for (let i = 0; i < 4; i++) b.gat({ pos: [-L / 2 + L / 8 + (i * L) / 4, 0, t], dir: [0, 0, -1], d: 40, L: 15, label: 'manchet' });
    b.melding('let op', 'Brandveiligheid: altijd metalen manchetten, kaarsen niet onbeheerd laten branden, blok op een onbrandbare onderzetter.');
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${L} × ${w} × ${t} mm`);
    b.stap('Zaag het blok, rond alle randen af en schuur fijn (K240).');
    b.stap('Boor 4 gaten Ø40 × 15 mm (forstnerboor) voor de manchetten.');
    b.stap('Werk af met olie of witte lazuur, plaats manchetten en kaarsen.');
  },
};

// ===================================================================== kerststal
export const kerststal = { // #90
  id: 'kerststal', naam: 'Kerststal', sv: 'Julkrubba', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Open stalletje met zadeldak voor kerstbeeldjes: bodem, achterwand met puntgevel, twee voorpaaltjes en dakplanken.',
  parameters: [getal('breedte', 'Breedte', 300, 800, 500), getal('diepte', 'Diepte', 200, 400, 250), afw('geen')],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const W = p.breedte, D = p.diepte, X = W / 2, he = Math.round(W * 0.55), hn = he + Math.round(W * 0.3);   // goot- en nokhoogte
    const tb = 15, a = Math.atan2(hn - he, X), ca = Math.cos(a), sa = Math.sin(a);
    for (const [y0, y1] of plankjes(-D / 2, D / 2, 95, 0)) { const bd = b.blok({ naam: 'Bodem', doorsnede: '15x95', min: [-X - 20, y0, 0], max: [X + 20, y1, tb], rip: rip(y1 - y0, 95), ripSneden: 1, opmerking: 'planken tot een paneel verlijmen' }); bd.verlijmd = true; }
    // achterwand: verticale planken, bovenkant volgt het dak
    const yA = D / 2 - tb, zr = (x) => he + (hn - he) * (1 - Math.abs(x) / X);
    for (const [x0, x1] of plankjes(-X, X, 95, 2)) {
      const pts = [[x0, yA, tb], [x1, yA, tb], [x1, yA, zr(x1)], ...(x0 < 0 && x1 > 0 ? [[0, yA, hn]] : []), [x0, yA, zr(x0)]];
      b.deel({ naam: 'Achterwandplank', doorsnede: '15x95', poly: pts, n: [0, 1, 0], as: [0, 0, 1], lengte: Math.max(zr(x0), zr(x1), x0 < 0 && x1 > 0 ? hn : 0) - tb, hoekB: +(a * 180 / Math.PI).toFixed(0), rip: rip(x1 - x0, 95), ripSneden: 1 });
      b.schroef({ pos: [(x0 + x1) / 2, D / 2 - 7.5, 0], dir: [0, 0, 1], door: tb, ontvang: 60, inslag: 12, type: 'traskruv', label: 'bodem–achterwand (van onderaf)' });
    }
    // voorpaaltjes en voorgevel-spanten
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - 21 : -X;
      const h = 30 / ca;
      b.blok({ naam: 'Paaltje', doorsnede: '21x43', min: [x0, -D / 2, tb], max: [x0 + 21, -D / 2 + 43, he - h] });
      b.schroef({ pos: [x0 + 10.5, -D / 2 + 21.5, 0], dir: [0, 0, 1], door: tb, ontvang: 100, inslag: 25, type: 'traskruv', label: 'bodem–paaltje (+ lijm)' });
      const xr = s > 0 ? X : -X, xr2 = 0;
      b.deel({ naam: 'Spant voor', doorsnede: '21x43', poly: [[xr, -D / 2, he - h], [xr2, -D / 2, hn - h], [xr2, -D / 2, hn], [xr, -D / 2, he]], n: [0, 1, 0], as: norm([-s * X, 0, hn - he]), lengte: X / ca, hoekA: +(a * 180 / Math.PI).toFixed(0), hoekB: +(90 - a * 180 / Math.PI).toFixed(0), rip: 30, opmerking: 'gerept op 30, onderkant ligt op het paaltje' });
      { const xs = s * (X - 10.5), ztop = he + 10.5 * Math.tan(a);   // spant op het paaltje
        b.schroef({ pos: [xs, -D / 2 + 10.5, ztop], dir: [0, 0, -1], door: h + 10.5 * Math.tan(a), ontvang: he - h - tb, inslag: 20, type: 'traskruv', label: 'spant–paaltje (+ lijm, onder het dak)' }); }
    }
    // dak: per kant planken langs de diepte, in het dakvlak
    for (const s of [1, -1]) {
      const d = [s * ca, 0, -sa], nrm = [s * sa, 0, ca];
      const Ls = X / ca + 30, R = [0, 0, hn];
      // nok gesloten: de rechter helft loopt door tot over de linker, de linker stopt eronder (geen V-gleuf)
      const s2a = Math.sin(2 * a), uStart = s > 0 ? -tb / s2a : (tb * Math.cos(2 * a)) / s2a;
      for (const [s0, s1] of plankjes(uStart, Ls, 95, 0)) {
        const Q = (u, y) => [R[0] + u * d[0], y, R[2] + u * d[2]];
        b.deel({ naam: 'Dakplank', doorsnede: '15x95', poly: [Q(s0, -D / 2 - 20), Q(s1, -D / 2 - 20), Q(s1, D / 2 + 10), Q(s0, D / 2 + 10)], n: nrm, as: [0, 1, 0], lengte: D + 30, rip: rip(s1 - s0, 95), ripSneden: 1 });
        // op het voorspant en op de achterwand: 2 schroefjes per plank per steunpunt
        const lo = s0 + 10, hi = Math.min(s1 - 10, Ls - 30 - 8);   // niet in de overstek voorbij de gevel
        // twee schroefjes die in hetzelfde onderdeel eronder vallen (de achterwand bestaat uit losse planken)
        const onder = (u, y) => { const q = Q(u, y); return b.delen.find((e) => e.naam !== 'Dakplank' && binnen(e, [q[0] - nrm[0] * 5, y, q[2] - nrm[2] * 5], -3) && binnen(e, [q[0] - nrm[0] * 14, y, q[2] - nrm[2] * 14], -3)); };
        const paar = (y) => {
          const us = []; for (let u = lo; u <= hi + 0.01; u += 2) us.push(u);
          for (const a of us) for (const c of us) if (c - a >= 16 && onder(a, y) && onder(a, y) === onder(c, y)) return [a, c];
          const een = us.find((u) => onder(u, y)); return een !== undefined ? [een] : [];
        };
        for (const y of [-D / 2 + 10.5, yA + 7.5]) for (const u of paar(y)) {
          const q = Q(u, y); b.schroef({ pos: [q[0] + nrm[0] * tb, y, q[2] + nrm[2] * tb], dir: [-nrm[0], 0, -nrm[2]], door: tb, ontvang: 30, inslag: 15, type: 'traskruv', label: y < 0 ? 'dakplank–spant' : 'dakplank–achterwand' });
        }
      }
    }
    b.lijmen(10);
    b.melding('info', 'Lijm en schroefjes 4×30 (voorboren 2,5 mm); het stalletje is decoratief. Strooi wat stro of mos op de bodem.');
    b.maat('voor', [-X - 20, 0, 0], [X + 20, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X - 20, 0, 0], [-X - 20, 0, hn], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${W + 40} × ${D + 30} × ${hn + 20} mm`);
    b.stap('Zaag bodem-, achterwand- en dakplanken, paaltjes en spantjes. Zaag de bovenkant van de achterwandplanken onder de dakhelling.');
    b.stap('Lijm en spijker de achterwand op de bodem, zet de paaltjes en de spantjes voor.');
    b.stap('Leg de dakplanken; laat ze aan de voorkant 20 mm overstekken. Werk eventueel af met beits of laat het hout ruw.');
  },
};

// ===================================================================== midzomerstang
export const midzomerstang = { // #93
  id: 'midzomerstang', naam: 'Midzomerstang (majstång)', sv: 'Midsommarstång', categorie: 'Seizoen & decoratie', buiten: true,
  beschrijving: 'Staande paal met dwarsbalk en twee ringen, om met berkentakken en bloemen te bekleden. Onderkant 60 cm in de grond of in een grondhuls.',
  parameters: [getal('hoogte', 'Hoogte boven de grond', 2500, 4500, 3200), getal('dwarsbalk', 'Lengte dwarsbalk', 1000, 2000, 1400), afw('geen')],
  groepen: () => ['tryckimpregnerat'],
  bevMat: () => 'varmforzinkad',
  bouw(p, b) {
    const H = p.hoogte, Lb = p.dwarsbalk, zd = H - 700;
    b.blok({ naam: 'Paal', doorsnede: '95x95', min: [-47.5, -47.5, -600], max: [47.5, 47.5, H], opmerking: 'kop schuin afzagen (piramide), onderkant 600 in de grond' });
    b.blok({ naam: 'Dwarsbalk', doorsnede: '45x95', afschuin: { richting: [0, 0, -1], maat: 30 },  min: [-Lb / 2, -47.5 - 45, zd], max: [Lb / 2, -47.5, zd + 95], opmerking: 'uiteinden afronden' });
    b.bout({ pos: [0, -92.5, zd + 30], dir: [0, 1, 0], klem: 140, d: 10, label: 'dwarsbalk–paal' });
    b.bout({ pos: [0, -92.5, zd + 70], dir: [0, 1, 0], klem: 140, d: 10, label: 'dwarsbalk–paal' });
    // twee ringen (groen, ijzerdraad + takken) aan de uiteinden
    const R = 330, r = 270, N = 16;
    for (const s of [1, -1]) {
      const xc = s * (Lb / 2 - 60), zc = zd - R;
      for (let i = 0; i < N; i++) {
        const t0 = Math.PI / 2 + (i * 2 * Math.PI) / N, t1 = t0 + (2 * Math.PI) / N;
        const P = (rr, t) => [xc + rr * Math.cos(t), -47.5 - 45 - 30, zc + rr * Math.sin(t)];
        b.bekleding({ naam: 'Ring (groen)', poly: [P(r, t0), P(R, t0), P(R, t1), P(r, t1)], n: [0, 1, 0], as: [1, 0, 0], t: 30, kleur: '#4f7d3a' });
      }
    }
        b.buiging({ naam: 'Paal (wind op groen, 15 kg zijdelings bovenaan)', L: H, t: 95, w: 95, n: 1, P: 150, soort: 'uitkraging' });
    b.melding('info', 'Ringen: wapeningsstaal of ijzerdraad Ø6 tot een ring buigen (Ø ± 600), omwikkelen met berkentakken en bloemen. Paal 60 cm ingraven (met grind) of in een grondhuls (stolpsko).');
    b.maat('voor', [-Lb / 2, 0, zd + 95], [Lb / 2, 0, zd + 95], 'h', 'boven', 0);
    b.maat('voor', [-Lb / 2, 0, 0], [-Lb / 2, 0, H], 'v', 'links', 0);
    b.infoRegel('Paal', `95 × 95 × ${H + 600} mm (waarvan 600 in de grond)`);
    b.stap('Zaag paal en dwarsbalk; zaag de paalkop als piramide af.');
    b.stap('Bout de dwarsbalk op 70 cm onder de top (2 slotbouten M10).');
    b.stap('Bekleed paal, dwarsbalk en ringen met berkentakken en bloemen (op midzomerafton), hang de ringen op en zet de paal samen rechtop.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [kapstok, snijplankrek, dienblad, hoofdeinde, skirek, droogrek, gereedschapswand, adventskandelaar, kerststal, midzomerstang];

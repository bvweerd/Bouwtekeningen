// Wandwijnrek: staande balken 45 × 95 tegen de muur met schuin geboorde gaten voor de flessenhals. De fles steekt
// schuin omhoog naar voren (etiket zichtbaar), zoals de gangbare "vinhållare för vägg". Geen losse delen: elke
// staander hangt met 2 verzonken muurschroeven + pluggen aan de muur, de gaten gestopt met een houtplugje.
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

const FLES = { d: 82, hals: 30, kg: 1.5, lengte: 300 };

export default {
  id: 'wandwijnrek',
  categorie: 'Keuken & eetkamer',
  naam: 'Wandwijnrek (flessen schuin)',
  sv: 'Vinhållare för vägg',
  buiten: false,
  beschrijving: 'Wijnrek aan de muur: geschaafde balken 45 × 95 met schuin geboorde gaten Ø32 voor de flessenhals. De flessen steken schuin omhoog naar voren – om te tonen en voor flessen die binnen een paar maanden open gaan.',
  parameters: [
    { id: 'flessen', label: 'Flessen per kolom', groep: 'Afmetingen', type: 'getal', min: 2, max: 10, stap: 1, standaard: 5 },
    { id: 'kolommen', label: 'Kolommen', groep: 'Afmetingen', type: 'getal', min: 1, max: 4, stap: 1, standaard: 2 },
    { id: 'hoek', label: 'Hoek van de fles', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 10, max: 30, stap: 5, standaard: 15, hint: 'boven horizontaal; hoe schuiner, hoe meer etiket je ziet' },
    { id: 'balk', label: 'Balk', groep: 'Materiaal', type: 'keuze', standaard: '45x95', opties: [{ waarde: '45x95', label: '45 × 95 mm (geschaafd vuren)' }, { waarde: '45x70', label: '45 × 70 mm (smaller)' }] },
    { id: 'toonFlessen', label: 'Flessen tonen (3D en tekening)', groep: 'Opties', type: 'vink', standaard: true },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const { t, w } = parseMaat(p.balk);                  // t = diepte (van de muur af), w = breedte (zichtvlak)
    const a = (p.hoek * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const n = p.flessen, k = p.kolommen;
    const dGat = 32;
    // hart-op-hart: de flessen liggen evenwijdig; loodrecht op hun as ≥ fles + 12 mm ruimte om te pakken
    const pitch = Math.ceil((FLES.d + 12) / ca / 5) * 5;
    const eind = 70;                                    // hout boven het bovenste en onder het onderste gat
    const L = (n - 1) * pitch + 2 * eind;
    const kolom = Math.max(w, FLES.d) + 60;             // hart-op-hart kolommen: flessen ernaast niet tegen elkaar
    const z0 = 0;                                       // onderkant rek (aan de muur op ± 900 mm)
    const xs = Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * kolom);
    if (w - dGat < 2 * 18) { b.melding('fout', `Balk ${p.balk} te smal voor gaten Ø${dGat}.`); b.afbreken(); return; }

    // fles ter illustratie (alleen 3D/tekening): hals door het gat tot vlak voor de muur, schouder ± 60 mm voor de balk
    const u = [0, -ca, sa], e1 = [1, 0, 0], e2 = [0, sa, ca];
    const op = (c, sAs, r, th) => c.map((v, i) => v + u[i] * sAs + r * (Math.cos(th) * e1[i] + Math.sin(th) * e2[i]));
    const cilinder = (naam, c, s0, s1, d, kleur) => b.bekleding({ naam, poly: Array.from({ length: 8 }, (_, j) => op(c, s0, d / 2, (j * Math.PI) / 4 + Math.PI / 8)), n: u, as: e1, t: s1 - s0, kleur, doorzicht: 0.8 });
    const fles = (c) => {
      cilinder('Fles (hals)', c, -(t / ca - 5), 60, FLES.hals, '#1f3d2b');
      cilinder('Fles', c, 60, 60 + 220, FLES.d, '#1f3d2b');
    };
    for (const xc of xs) {
      if (xc !== xs[0]) b.nieuweEenheid();               // elke staander hangt los aan de muur
      b.blok({ naam: 'Staander', doorsnede: p.balk, min: [xc - w / 2, -t, z0], max: [xc + w / 2, 0, z0 + L], afschuin: [{ richting: [0, 0, 1], maat: 20 }, { richting: [0, 0, -1], maat: 20 }], opmerking: `alle randen licht afronden; ${n} gaten Ø${dGat} onder ${p.hoek}°` });
      // halsgaten: van voren schuin naar beneden-achter geboord, zodat de fles schuin omhoog naar voren steekt
      for (let i = 0; i < n; i++) {
        const z = z0 + eind + i * pitch;
        b.gat({ pos: [xc, -t, z], dir: [0, ca, -sa], d: dGat, L: t / ca, label: `halsgat Ø${dGat} onder ${p.hoek}° (forstnerboor, boormal)` });
        if (p.toonFlessen) fles([xc, -t, z]);
      }
      // ophangen: 2 verzonken muurschroeven tussen de gaten in (boven en onder), gat gestopt met een houtplugje
      for (const z of [z0 + eind / 2, z0 + L - eind / 2]) b.gat({ pos: [xc, -t, z], dir: [0, 1, 0], d: 10, L: t, label: 'muur: schroef 6 × 80 + plug, Ø10 verzonken en gestopt met een houtplugje' });
    }
    b.artikel('houtdeuvel', 2 * k, 'houtplugje Ø10 over de verzonken muurschroef (inlijmen, gelijk schaven)');

    // ---- maten en info ----
    const X0 = xs[0] - w / 2, X1 = xs[k - 1] + w / 2;
    b.maat('voor', [X0, 0, z0 + L], [X1, 0, z0 + L], 'h', 'boven', 0);
    if (k > 1) b.maat('voor', [xs[0], 0, z0], [xs[1], 0, z0], 'h', 'onder', 0);
    b.maat('voor', [X0, 0, z0], [X0, 0, z0 + L], 'v', 'links', 0);
    if (n > 1) b.maat('voor', [X0, 0, z0 + eind], [X0, 0, z0 + eind + pitch], 'v', 'links', 1);
    b.maat('zij', [0, -t, z0 + L], [0, 0, z0 + L], 'h', 'boven', 0);
    b.infoRegel('Flessen', `${n * k} (${k} × ${n}), hart-op-hart ${pitch} mm, ${p.hoek}° omhoog`);
    b.infoRegel('Gewicht vol', `± ${Math.round(n * k * FLES.kg)} kg aan de muur (${Math.round(n * FLES.kg)} kg per staander)`);
    b.melding('info', `Hang het rek met de onderkant op ± 900 mm. Muur: per staander 2 schroeven 6 × 80 met pluggen voor steen of beton; in gips met hollewandpluggen (± ${Math.round(n * FLES.kg)} kg per staander) of liefst in een stijl. Rechtop wijzende flessen staan niet lang: drink ze binnen een paar maanden.`);

    b.stap(`Zaag de staanders op ${Math.round(L)} mm en schuin de vier hoeken af (20 mm, 45°). Rond alle randen licht af en schuur (K120 → K180).`);
    b.stap(`Teken de gaten af: hart van de balk, eerste gat ${eind} mm van onder, daarna om de ${pitch} mm. Boor ze met een forstnerboor Ø${dGat} onder ${p.hoek}° (boormal: een klosje met een schuin gat, of de boorstandaard schuin gezet), van voren naar beneden-achter.`);
    b.stap('Boor boven en onder een gat Ø10 verzonken voor de muurschroef; olie of lak het hout.');
    b.stap(`Hang de staanders waterpas en loodrecht op, ${kolom} mm hart-op-hart, met 2 schroeven en pluggen per staander. Lijm de houtplugjes in de verzonken gaten en schaaf ze gelijk.`);
  },
};

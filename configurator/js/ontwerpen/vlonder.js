// Vlonder / douchemat / plantenvlonder: latten op 2–4 onderregels.
import { parseMaat } from '../kern/catalogus.js';

function maakVlonder(preset) {
  const s = preset.std, buiten = !!preset.buiten;
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: preset.bereik.lengte[0], max: preset.bereik.lengte[1], stap: 10, standaard: s.lengte },
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: preset.bereik.breedte[0], max: preset.bereik.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'lat', label: 'Latten', groep: 'Materiaal', type: 'keuze', standaard: s.lat, opties: (buiten ? ['28x120', '28x145', '22x95', '34x145'] : ['21x43', '21x69', '21x95']).map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
      { id: 'spleet', label: 'Spleet', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 3, max: 15, stap: 1, standaard: s.spleet },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: buiten ? 'traolja' : 'lack' },
    ],
    groepen: () => (buiten ? ['trall', 'tryckimpregnerat'] : ['planhyvlat', 'konstruktionsvirke']),
    bevMat: () => (buiten ? 'rvs_a2' : 'rvs_a2'),
    bouw(p, b) {
      const { t, w } = parseMaat(p.lat);
      const regel = buiten ? '45x70' : '21x43', { t: tr, w: wr } = parseMaat(regel);
      const L = p.lengte, B = p.breedte;
      const nR = Math.max(2, Math.ceil(B / (buiten ? 600 : 350)) + 1);
      const ys = Array.from({ length: nR }, (_, i) => -B / 2 + 40 + (i * (B - 80)) / (nR - 1));
      const hr = buiten ? wr : tr;                           // regel staand (buiten) of plat (binnen)
      const br = buiten ? tr : wr;
      // hele latten over precies de ingestelde lengte: de spleet wordt iets aangepast (nooit de maat afronden)
      let n = Math.max(1, Math.round((L + p.spleet) / (w + p.spleet)));
      if (n > 1 && (L - n * w) / (n - 1) < 2) n--;
      const sp = n > 1 ? (L - n * w) / (n - 1) : 0, L2 = n > 1 ? L : w;
      if (n > 1 && Math.abs(sp - p.spleet) > 0.5) b.aangepast(`Spleet ${p.spleet} → ${sp.toFixed(1).replace('.', ',')} mm, zodat ${n} hele latten precies ${L} mm vullen.`);
      const LR = L2 - 40;                                  // onderregels 20 mm binnen de buitenste latten
      for (const y of ys) {
        if (buiten) b.blok({ naam: 'Onderregel', doorsnede: regel, min: [-LR / 2, y - br / 2, 0], max: [LR / 2, y + br / 2, hr] });
        else b.blok({ naam: 'Onderregel', doorsnede: regel, min: [-LR / 2, y - br / 2, 0], max: [LR / 2, y + br / 2, hr] });
      }
      for (let i = 0; i < n; i++) {
        const x0 = -L2 / 2 + i * (w + sp);
        b.blok({ naam: 'Lat', doorsnede: p.lat, min: [x0, -B / 2, hr], max: [x0 + w, B / 2, hr + t] });
        // elke lat vast, ook de buitenste (onderregels beginnen 20 mm binnen de rand)
        const xs = Math.min(Math.max(x0 + w / 2, -LR / 2 + 10), LR / 2 - 10);
        for (const y of ys) if (xs > x0 + 6 && xs < x0 + w - 6) b.schroef({ vanAchter: true, pos: [xs, y, hr + t], dir: [0, 0, -1], door: t, ontvang: hr, type: buiten ? 'trallskruv' : 'traskruv', label: 'lat–onderregel' });
      }
      b.buiging({ naam: 'Latten (voet van 100 kg)', L: (B - 80) / (nR - 1), t, w, n: Math.max(1, Math.floor(120 / (w + sp))), P: 1000 });
      if (!buiten) b.melding('info', 'Douchemat: RVS-schroeven, latten rondom afronden en meerdere lagen lak of olie; laat de mat na gebruik drogen.');
      b.maat('voor', [-L2 / 2, 0, 0], [L2 / 2, 0, 0], 'h', 'onder', 0);
      b.maat('zij', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'onder', 0);
      b.maat('voor', [-L2 / 2, 0, 0], [-L2 / 2, 0, hr + t], 'v', 'links', 0);
      b.infoRegel('Buitenmaat', `${L2} × ${B} × ${hr + t} mm`);
      b.stap('Zaag latten en onderregels op lengte, rond alle randen af en schuur.');
      b.stap(`Leg de onderregels evenwijdig, leg de latten erop met ${p.spleet} mm afstandhouders en schroef ze vast (voorboren bij de uiteinden).`);
    },
  };
}

export const douchemat = maakVlonder({ // #89
  id: 'douchemat', naam: 'Douchemat / badmat van latten', sv: 'Duschmatta / trall', categorie: 'Badkamer & sauna',
  beschrijving: 'Houten mat voor in of naast de douche of sauna.', std: { lengte: 600, breedte: 450, lat: '21x43', spleet: 8 },
  bereik: { lengte: [300, 1200], breedte: [300, 800] },
});

export const vlonder = maakVlonder({ // terrasvlonder klein
  id: 'vlonder', naam: 'Vlonder / tegelvlonder', sv: 'Trallruta', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Losse vlonder of tegel van terrasplanken op onderregels, voor op tegels, balkon of gras.', std: { lengte: 1000, breedte: 1000, lat: '28x120', spleet: 6 },
  bereik: { lengte: [400, 2400], breedte: [400, 1800] },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [douchemat, vlonder];

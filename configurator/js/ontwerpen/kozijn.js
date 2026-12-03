// Kozijnen met binnendeur, buitendeur of raam (Zweedse modulmaten).
//  - maten vanuit de muuropening (modul = hålmått): karmyttermått = modul − 20 (± 10 mm drevmått rondom,
//    zoals Nordiska Fönster/Bauhaus: gat 15–20 mm groter dan de karm, voeg max. 20 mm)
//  - karm van snickerivirke 45 × muurdikte, stoplat 15 × 27, foderlijsten 12 × 70 met verstek aan beide
//    kanten (dekt karm + voeg), karmskruv achter de stoplat direct bij een kilpaar; drevremsa in de voeg
//    met diffusiedichte kit aan de binnenkant; raam op bärklossar; de muur wordt grijs getoond
//  - deur: stijl-en-regel 45 mm met vullingen van verlijmde planken 15 × 95 tussen latten 15 × 27
//    (of glas boven), blinde deuvels + lijm, 3 scharnieren, slot op 1000 mm
//  - buitendeur: tröskel met afschot en waterhol, regenlat, tochtstrip, draait naar buiten (Zweeds)
//  - raam: schuine onderdorpel met waterslag, draairaam 45 × 70, 2-glas tussen glaslatten 12 × 44
import { VULLING, bouwDeur } from '../bouwstenen/deur.js';
import { glasParameter, sponningParameter, RAAMTYPES, bouwRaam } from '../bouwstenen/raam.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

const GROEPEN = () => ['snickeri', 'planhyvlat', 'konstruktionsvirke', 'panel'];
const GLAS_NAMEN = { dubbel: '2-glas 4-16-4 (24 mm)', triple: '3-glas 4-12-4-12-4 (36 mm)' };

const modulOpties = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map((m) => ({ waarde: String(m), label: `M${m} (${m * 100} mm)` }));
const muurOpties = (lijst) => lijst.map(([d, t]) => ({ waarde: String(d), label: `${d} mm – ${t}` }));

function deurOntwerp({ id, naam, sv, buiten }) {
  return {
    id, naam, sv, categorie: 'Deuren & ramen', buiten,
    beschrijving: buiten
      ? 'Buitendeur met kozijn voor schuur, berging of tuinhuis: stijl-en-regeldeur, tröskel met afschot, tochtstrip en regenlat. Draait naar buiten, zoals in Zweden gebruikelijk.'
      : 'Binnendeur met kozijn in Zweedse modulmaten: kozijn van kwastarm grenen, stijl-en-regeldeur met massieve vullingen (of glas), foderlijsten aan beide kanten.',
    parameters: [
      { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '10' : '9', opties: modulOpties(7, 10), hint: 'muuropening; M9 = 900 mm' },
      { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '21', opties: modulOpties(20, 21) },
      { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '145' : '95', opties: muurOpties(buiten ? [[145, 'houtskeletwand 120 + gips/panel'], [170, 'houtskeletwand 145 + gips/panel']] : [[95, 'regelwand 70 + 2 × gips'], [120, 'regelwand 95 + 2 × gips'], [145, 'regelwand 120 + 2 × gips']]) },
      buiten
        ? { id: 'deurtype', label: 'Deurblad', groep: 'Uitvoering', type: 'keuze', standaard: 'geisoleerd', opties: [{ waarde: 'geisoleerd', label: 'geïsoleerd (79 mm: planken buiten, PIR, multiplex binnen)' }, { waarde: 'paneel', label: 'stijl-en-regel 45 mm (schuur, onverwarmd)' }] }
        : { id: 'deurtype', label: 'Deurblad', groep: 'Uitvoering', type: 'keuze', standaard: 'paneel', opties: [{ waarde: 'paneel', label: 'stijl-en-regel met vullingen (45 mm)' }, { waarde: 'vlak', label: 'vlakke stompe deur (40 mm, hardboard)' }] },
      buiten
        ? { id: 'glasDeur', label: 'Glas in het bovenvak', groep: 'Uitvoering', type: 'keuze', standaard: 'geen', zichtbaar: (p) => p.deurtype === 'geisoleerd', opties: [{ waarde: 'geen', label: 'geen' }, { waarde: 'dubbel', label: GLAS_NAMEN.dubbel }, { waarde: 'triple', label: GLAS_NAMEN.triple }] }
        : { id: 'vulling', label: 'Vulling vlakke deur', groep: 'Uitvoering', type: 'keuze', standaard: 'ribben', zichtbaar: (p) => p.deurtype === 'vlak', opties: Object.entries(VULLING).map(([waarde, v]) => ({ waarde, label: v.naam })) },
      buiten ? null
        : { id: 'glas', label: 'Glas in het bovenvak', groep: 'Uitvoering', type: 'vink', standaard: false, zichtbaar: (p) => p.deurtype !== 'vlak' },
      ...(buiten ? [{ id: 'droppbleck', label: 'Droppbleck boven het kozijn', groep: 'Uitvoering', type: 'vink', standaard: true, hint: 'afdekprofiel met druiprand; mag weg onder een ruim dakoverstek' }] : []),
      { id: 'draairichting', label: 'Scharnierkant', groep: 'Uitvoering', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links (gezien van de draaikant)' }, { waarde: 'rechts', label: 'rechts' }] },
      afwerkingParameter(buiten ? 'lack' : 'lack'),
    ].filter(Boolean),
    groepen: GROEPEN,
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwDeur(p, b, { buiten }); },
  };
}

export const binnendeur = deurOntwerp({ id: 'binnendeur', naam: 'Binnendeur met kozijn', sv: 'Innerdörr med karm', buiten: false });
export const buitendeur = deurOntwerp({ id: 'buitendeur', naam: 'Buitendeur met kozijn (schuur/berging)', sv: 'Ytterdörr med karm', buiten: true });

export const raam = {
  id: 'raam', naam: 'Raam met kozijn', sv: 'Fönster med karm', categorie: 'Deuren & ramen', buiten: true,
  beschrijving: 'Raamkozijn in Zweedse modulmaten: openslaand, uitzetraam, stolpraam of vast; enkel glas, 2-glas of 3-glas in een gefreesde sponning (of tussen glaslatten); schuine onderdorpel met waterslag. Voor tuinhuis, berging of schuur.',
  parameters: [
    { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'borstwering', label: 'Onderkant opening', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1500, stap: 10, standaard: 900, hint: 'hoogte vanaf de vloer' },
    { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: '145', opties: muurOpties([[120, 'regelwand 95 + panel'], [145, 'houtskeletwand 120 + panel'], [170, 'houtskeletwand 145 + panel']]) },
    { id: 'type', label: 'Soort raam', groep: 'Uitvoering', type: 'keuze', standaard: 'openslaand', opties: Object.entries(RAAMTYPES).map(([waarde, label]) => ({ waarde, label })) },
    { id: 'vakken', label: 'Vakken', groep: 'Uitvoering', type: 'keuze', standaard: 'auto', zichtbaar: (p) => p.type !== 'stolp', opties: [{ waarde: 'auto', label: 'automatisch (2 vanaf 1200 breed)' }, { waarde: '1', label: '1 vak' }, { waarde: '2', label: '2 vakken met middenpost' }] },
    glasParameter('dubbel'),
    sponningParameter(),
    { id: 'droppbleck', label: 'Droppbleck boven het kozijn', groep: 'Uitvoering', type: 'vink', standaard: true, hint: 'afdekprofiel met druiprand; mag weg onder een ruim dakoverstek' },
    afwerkingParameter('lack'),
  ],
  groepen: GROEPEN,
  bevMat: () => 'forzinkad',
  bouw(p, b) { bouwRaam(p, b); },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [binnendeur, buitendeur, raam];

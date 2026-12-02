// Register van alle ontwerpen. Nieuw ontwerp: maak een bestand in deze map,
// of voeg een preset toe aan een familie (tafels.js, kasten.js, ...), en registreer het hier.
// `categorie` bepaalt de groep in de keuzelijst.
import picknicktafel from './picknicktafel.js';
import bijzettafel from './bijzettafel.js';
import werkbank from './werkbank.js';
import plantenbak from './plantenbak.js';
import wijnrek from './wijnrek.js';
import tuinbank from './tuinbank.js';
import loungebank from './loungebank.js';
import { hoekloungebank } from './hoekbank.js';
import tvmeubel from './tvmeubel.js';
import schommelbank from './schommelbank.js';
import * as tafels from './tafels.js';
import * as stoelen from './stoelen.js';
import ligbed from './ligbed.js';
import stapelbed from './stapelbed.js';
import boomrondbank from './boomrondbank.js';
import skistandaard from './skistandaard.js';
import * as kozijnen from './kozijn.js';
import klappicknicktafel from './klappicknick.js';
import * as kasten from './kasten.js';
import * as kisten from './kisten.js';
import * as rekken from './rekken.js';
import kledingrek from './kledingrek.js';
import bedframe from './bedframe.js';
import * as vlonders from './vlonder.js';
import * as werkplaats from './werkplaats.js';
import * as wand from './wand.js';
import * as tuin from './tuin.js';
import * as tuin2 from './tuin2.js';
import * as berging from './berging.js';
import * as tuinhuis from './tuinhuis.js';
import * as overkapping from './overkapping.js';
import * as kas from './kas.js';
import * as klein from './klein.js';
import * as meubels2 from './meubels2.js';
import * as sauna from './sauna.js';
import * as decoratie from './decoratie.js';
import * as varianten from './varianten.js';

const cat = (o, c) => (o.categorie ? o : { ...o, categorie: c });

export const ontwerpen = [
  cat(werkbank, 'Werkplaats'),
  cat(picknicktafel, 'Tuin & terras'), klappicknicktafel, cat(tuinbank, 'Tuin & terras'), cat(loungebank, 'Tuin & terras'), cat(hoekloungebank, 'Tuin & terras'), ligbed, boomrondbank, skistandaard, ...Object.values(kozijnen).filter((o) => o?.id && o.bouw),
  cat(schommelbank, 'Tuin & terras'), cat(plantenbak, 'Tuin & terras'),
  bijzettafel, cat(tvmeubel, 'Woonkamer'),
  cat(wijnrek, 'Keuken & eetkamer'),
  ...Object.values(tafels), ...Object.values(stoelen),
  ...Object.values(kasten),
  ...Object.values(kisten),
  ...Object.values(rekken), kledingrek,
  bedframe, stapelbed, ...Object.values(vlonders), ...Object.values(werkplaats), ...Object.values(wand),
  ...Object.values(tuin), ...Object.values(tuin2), ...Object.values(berging), ...Object.values(tuinhuis), ...Object.values(overkapping), ...Object.values(kas), ...Object.values(klein), ...Object.values(meubels2), ...Object.values(sauna), ...Object.values(decoratie), ...Object.values(varianten),
];

export const CATEGORIEEN = ['Tuin & terras', 'Woonkamer', 'Keuken & eetkamer', 'Slaapkamer & kinderkamer', 'Opbergen', 'Werkplaats', 'Badkamer & sauna', 'Deuren & ramen', 'Seizoen & decoratie'];

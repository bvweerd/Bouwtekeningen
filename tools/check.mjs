// Automatische controle van ontwerpen: standaardinstelling + N willekeurige instellingen per ontwerp,
// parallel over alle processorkernen.
//
//   node tools/check.mjs                      alle ontwerpen, 40 runs elk
//   node tools/check.mjs kast dressoir -n 300 alleen deze ontwerpen, 300 runs
//   node tools/check.mjs --seed 7             andere reeks willekeurige instellingen
//
// Uitvoer: per ontwerp de meldingen bij de standaardinstelling en elke soort controlefout of
// exceptie (met een voorbeeld-instelling om te reproduceren). Exitcode 1 als er iets fout is.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (naam, std) => { const i = args.indexOf(naam); if (i < 0) return std; const v = args[i + 1]; args.splice(i, 2); return Number(v); };

if (isMainThread) {
  const n = opt('-n', 40), seed = opt('--seed', 1);
  const { ontwerpen } = await import('./lib.mjs');
  const ids = args.length ? args : ontwerpen.map((o) => o.id);
  const kernen = Math.max(1, Math.min(os.cpus().length, ids.length));
  const brokken = Array.from({ length: kernen }, (_, i) => ids.filter((_, j) => j % kernen === i));
  const t0 = Date.now();
  const res = (await Promise.all(brokken.map((b) => new Promise((ok, nok) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { ids: b, n, seed } });
    w.on('message', ok); w.on('error', nok);
  })))).flat().sort((a, c) => ids.indexOf(a.id) - ids.indexOf(c.id));
  let slecht = 0;
  for (const r of res) {
    const regels = [];
    if (r.std.length) regels.push(...r.std.map((m) => `  standaard: ${m}`));
    for (const [k, v] of Object.entries(r.fouten)) regels.push(`  ${v.aantal}× ${k}\n      bv. ${JSON.stringify(v.voorbeeld)}`);
    if (regels.length) { slecht++; console.log(`✗ ${r.id}`); console.log(regels.join('\n')); }
  }
  const tot = res.reduce((s, r) => s + r.runs, 0);
  console.log(`\n${ids.length} ontwerp(en), ${tot} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${slecht ? `${slecht} met fouten` : 'alles schoon'}.`);
  process.exit(slecht ? 1 : 0);
} else {
  const { zoek, draai, rng, willekeurig, isControleFout, sleutel } = await import('./lib.mjs');
  const uit = [];
  for (const id of workerData.ids) {
    const o = zoek(id), r = rng(workerData.seed * 7919 + id.length * 31 + id.charCodeAt(0));
    const std = draai(o, {});
    // bij de standaardinstelling telt elke rode melding (ook sterkte en kantelen): die moet foutloos zijn
    // en geen gele "instelling aangepast": de standaard moet zonder aanpassing kloppen
    const stdFout = std.exceptie ? [`EXCEPTIE ${std.exceptie.message}`] : std.meldingen.filter((m) => m.type === 'fout' || m.code === 'aangepast').map((m) => (m.code === 'aangepast' ? 'aangepast: ' : '') + m.tekst.slice(0, 200));
    const fouten = {};
    for (let i = 0; i < workerData.n; i++) {
      const p = willekeurig(o, r), x = draai(o, p);
      const lijst = x.exceptie ? [`EXCEPTIE ${x.exceptie.message}`] : x.meldingen.filter(isControleFout).map((m) => m.tekst);
      for (const t of lijst) { const k = sleutel(t); (fouten[k] ??= { aantal: 0, voorbeeld: p }).aantal++; }
    }
    uit.push({ id, std: stdFout, fouten, runs: workerData.n + 1 });
  }
  parentPort.postMessage(uit);
}

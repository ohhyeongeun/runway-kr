"use strict";
const G = require("../engine.js");
const D = require("../data.js");
function run(cfg, mode = "careful", verbose = false) {
  const s = G.setup(cfg);
  let seed = s.initialSeed;
  const random = (n) => {
    seed = (Math.imul(22695477, seed) + 1) >>> 0;
    return seed % n;
  };
  for (let guard = 0; guard < 200 && s.phase !== "end"; guard++) {
    if (s.phase === "crisis") {
      const op = G.lifelines(s)[0];
      G.rescue(s, op ? op[0] : "file");
      continue;
    }
    if (s.phase === "event") {
      let i =
        {
          intro: 0,
          job: 0,
          sector: 1,
          payroll: 1,
          partner: 0,
          billing: 0,
          blitz: 0,
          stock: 0,
          law: 1,
          data: 1,
          downturn: 0,
          investor: 1,
          copy: 0,
          lucky: 1,
          refund: 1,
          vc: 0,
          audit: 0,
          board: 1,
        }[s.event] ?? 0;
      if (mode === "random") i = random(G.story(s).length - 4);
      if (mode === "passive") i = 0;
      G.choose(s, i);
    }
    for (let a = 0; a < 2 && mode !== "passive"; a++) {
      const f = G.forecast(s);
      const wants = [
        s.founder === 2 && s.month >= 7 && !s.independent && "spin",
        s.energy < 24 && "rest",
        s.team < 31 && "meet",
        s.risk > 55 && "legal",
        s.cash < 1200 && s.month < 25 && "ac",
        s.cash < 700 && "bank",
        s.month <= 2 && s.founder === 0 && "college",
        s.quality < 60 && "build",
        s.demand < 45 && "sales",
        s.rep < 60 && "ads",
        f.potential > f.capacity * 0.92 && s.staff < 3 && "hire",
        s.demand < 80 && "sales",
        s.quality < 92 && "build",
        s.rep < 91 && "ads",
        s.month > 11 &&
          s.staff &&
          (mode === "expand" || s.share < 50) &&
          s.markets.length < 3 &&
          s.cash > 2500 &&
          "city1",
        s.month > 11 &&
          s.staff &&
          (mode === "expand" || s.share < 50) &&
          s.markets.length < 3 &&
          s.cash > 2500 &&
          "city2",
        s.month > 11 &&
          s.staff &&
          (mode === "expand" || s.share < 50) &&
          s.markets.length < 3 &&
          s.cash > 2500 &&
          "city0",
        s.team < 80 && "meet",
        s.risk > 19 && "legal",
        s.energy < 65 && "rest",
        s.demand < 96 && "sales",
        s.rep < 95 && "ads",
        s.quality < 95 && "build",
        s.margin < 6 && s.month < 25 && "procure",
        s.energy < 90 && "rest",
        s.team < 93 && "meet",
        "focus",
      ].filter(Boolean);
      const options = G.options(s).filter((o) => !o.reason);
      const id =
        mode === "random"
          ? options[random(options.length)].id
          : wants.find((x) => options.some((o) => o.id === x));
      if (id) G.action(s, id);
    }
    if (verbose)
      console.log(
        s.month,
        s.event,
        s.used,
        s.cash,
        s.demand,
        s.quality,
        s.rep,
        s.energy,
        s.risk,
        s.team,
        s.staff,
        s.markets.length,
        s.profitSum,
      );
    G.closeMonth(s);
  }
  if (verbose) console.log(s.reason, G.targets(s));
  return s;
}
function batch(count = 360, mode = "careful") {
  let results = {},
    founders = D.founders.map((x) => [x.name, 0, 0, 0]),
    misses = [0, 0, 0, 0, 0, 0],
    examples = {};
  for (let i = 0; i < count; i++) {
    const cfg = {
      founder: i % 6,
      biz: Math.floor(i / 6) % 36,
      market: Math.floor(i / 216) % 14,
      seed: (i * 4376137 + 319321) >>> 0,
    };
    const s = run(cfg, mode);
    results[s.reason] = (results[s.reason] || 0) + 1;
    const r = founders[s.founder];
    r[1]++;
    if (s.reason.includes("성공")) {
      r[2]++;
      if (!examples[s.reason]) examples[s.reason] = cfg;
    }
    if (s.reason.includes("생존")) {
      r[3]++;
      G.targets(s).forEach((x, j) => (misses[j] += !x[2]));
    }
  }
  console.log(mode, count, results, founders, misses, examples);
  return results;
}
if (require.main === module) batch(Number(process.argv[2]) || 432, process.argv[3]);
module.exports = { batch, run };

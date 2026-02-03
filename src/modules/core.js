// Funções Matemáticas e Estatísticas

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const sum = arr => arr.reduce((a, b) => a + b, 0);

export const rngCrypto = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
};

export function mulberry32(a) {
  return function () {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function choice(arr, k, rand) {
  const res = [];
  const used = new Set();
  while (res.length < k) {
    const idx = Math.floor(rand() * arr.length);
    if (!used.has(idx)) {
      used.add(idx);
      res.push(arr[idx]);
    }
  }
  return res;
}

export function parseDrawLine(line) {
  const parts = line.replace(/\s+/g, ' ').replace(/,/g, ' ').trim().split(' ');
  const nums = [];
  for (const p of parts) {
    const v = parseInt(p, 10);
    if (Number.isFinite(v) && v >= 1 && v <= 25) nums.push(v);
  }
  const seen = new Set();
  const uniq = [];
  for (const v of nums) {
    if (!seen.has(v)) {
      seen.add(v);
      uniq.push(v);
    }
  }
  if (uniq.length >= 15) {
    return uniq.slice(0, 15).sort((a, b) => a - b);
  }
  return null;
}

export function parseDraws(text) {
  const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const draws = [];
  for (const line of lines) {
    const d = parseDrawLine(line);
    if (d) draws.push(d);
  }
  return draws;
}

export function formatDezenas(arr) {
  return arr.map(n => String(n).padStart(2, '0')).join(' ');
}

export function quadrantCounts(draw) {
  const q = [0, 0, 0, 0];
  for (const x of draw) {
    if (x <= 6) q[0]++;
    else if (x <= 12) q[1]++;
    else if (x <= 18) q[2]++;
    else q[3]++;
  }
  return q;
}

export function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter(x => B.has(x)).length;
  return inter / (30 - inter);
}

export function statsFromDraws(draws, alpha) {
  const N = draws.length;
  const freq = Array(26).fill(0);
  for (const d of draws) {
    for (const n of d) freq[n]++;
  }

  const rec = Array(26).fill(0);
  for (let i = 0; i < N; i++) {
    const w = Math.pow(alpha, (N - 1 - i));
    for (const n of draws[i]) rec[n] += w;
  }

  const evens = draws.map(d => d.filter(x => x % 2 === 0).length);
  const consec = draws.map(d => {
    const set = new Set(d);
    let c = 0;
    for (const x of d) {
      if (set.has(x + 1)) c++;
    }
    return c;
  });
  const sums = draws.map(d => sum(d));

  const percentile = (arr, p) => {
    const a = [...arr].sort((a, b) => a - b);
    const idx = (p / 100) * (a.length - 1);
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    const t = idx - lo;
    return a[lo] * (1 - t) + a[hi] * t;
  };

  const evenMedian = Math.round(percentile(evens, 50));
  const consecMedian = Math.round(percentile(consec, 50));
  const sumMedian = percentile(sums, 50);
  const p10 = percentile(sums, 10), p90 = percentile(sums, 90);

  return { freq, rec, evenMedian, consecMedian, sumMedian, p10, p90 };
}

export function normalize(vec) {
  const min = Math.min(...vec.slice(1));
  const max = Math.max(...vec.slice(1));
  return vec.map((v, i) => i === 0 ? 0 : (v - min) / ((max - min) || 1));
}

export function topPool(freq, rec, weightFreq = 0.6, weightRec = 0.4) {
  const fN = normalize(freq);
  const rN = normalize(rec);
  const score = Array(26).fill(0);
  for (let n = 1; n <= 25; n++) score[n] = weightFreq * fN[n] + weightRec * rN[n];
  const order = [...Array(25)].map((_, i) => i + 1).sort((a, b) => score[b] - score[a]);
  return { score, order };
}

export function fitness(draw, targets) {
  const even = draw.filter(x => x % 2 === 0).length;
  const s = sum(draw);
  const set = new Set(draw);
  let adj = 0;
  for (const x of draw) {
    if (set.has(x + 1)) adj++;
  }
  const q = quadrantCounts(draw);

  let pen = 0;
  pen += Math.abs(even - targets.evenMedian) * 1.0;
  if (s < targets.p10) pen += (targets.p10 - s) * 0.05;
  else if (s > targets.p90) pen += (s - targets.p90) * 0.05;
  pen += Math.abs(s - targets.sumMedian) * 0.01;
  pen += Math.abs(adj - targets.consecMedian) * 0.8;
  for (const qi of q) {
    if (qi > 6) pen += (qi - 6) * 0.7;
    if (qi < 2) pen += (2 - qi) * 0.4;
  }
  return pen;
}

export function generateGames(draws, params) {
  const { alpha, poolSize, numSamples, numJogos, jacLimit, seed, strategy, weightFreq, weightRec } = params;
  if (draws.length < 50) throw new Error("Forneça pelo menos 50 concursos válidos.");
  const st = statsFromDraws(draws, alpha);

  let finalWeightFreq = weightFreq / 100;
  let finalWeightRec = weightRec / 100;
  let pool = [];

  if (strategy === 'conservative') {
    finalWeightFreq = 0.8;
    finalWeightRec = 0.2;
  } else if (strategy === 'corrective') {
    finalWeightFreq = 0.3;
    finalWeightRec = 0.7;
    // Inverter recência para números atrasados
    const recInverted = st.rec.map((v, i) => i === 0 ? 0 : 1 - (v / Math.max(...st.rec.slice(1))));
    st.rec = recInverted;
  } else if (strategy === 'random') {
    const { order } = topPool(st.freq, st.rec, 0.5, 0.5);
    pool = order;
  }

  if (strategy !== 'random') {
    const { order } = topPool(st.freq, st.rec, finalWeightFreq, finalWeightRec);
    pool = order.slice(0, poolSize);
  }

  const rand = seed && seed.trim() !== '' ? mulberry32([...seed].reduce((a, c) => a + c.charCodeAt(0), 0)) : rngCrypto;

  const seen = new Set();
  const cands = [];
  const sortAsc = arr => [...arr].sort((a, b) => a - b);

  for (let i = 0; i < numSamples; i++) {
    const cand = sortAsc(choice(pool, 15, rand));
    const key = cand.join('-');
    if (seen.has(key)) continue;
    seen.add(key);
    const fit = fitness(cand, st);
    cands.push({ cand, fit });
  }
  cands.sort((a, b) => a.fit - b.fit);

  const sel = [];
  for (const { cand } of cands) {
    if (sel.length === 0) { sel.push(cand); continue; }
    const ok = sel.every(s => jaccard(cand, s) < jacLimit);
    if (ok) sel.push(cand);
    if (sel.length >= numJogos) break;
  }

  return { sel, st, pool };
}

export function runBacktestSimulation(draws, testSize, strategy, numGames, runs) {
  const testDraws = draws.slice(-testSize);
  const trainDraws = draws.slice(0, -testSize);
  const allResults = [];
  
  for (let run = 0; run < runs; run++) {
    const runResults = { hits: [] };
    for (let i = 0; i < testDraws.length; i++) {
      const currentDraw = testDraws[i];
      const params = {
        alpha: 0.995, poolSize: 18, numSamples: 2000, numJogos, jacLimit: 0.8, 
        seed: `bt-${run}-${i}`, strategy, weightFreq: 60, weightRec: 40
      };
      
      // Usamos a função generateGames importada/exportada neste mesmo arquivo
      const { sel } = generateGames(trainDraws, params);
      
      sel.forEach(game => {
        const hits = game.filter(n => currentDraw.includes(n)).length;
        runResults.hits.push(hits);
      });
      trainDraws.push(currentDraw);
    }
    allResults.push(runResults);
  }
  
  const allHits = allResults.flatMap(r => r.hits);
  const avgHits = (allHits.reduce((a, b) => a + b, 0) / allHits.length).toFixed(2);
  const bestHits = Math.max(...allHits);
  const worstHits = Math.min(...allHits);
  const hitDistribution = Array(16).fill(0);
  allHits.forEach(h => hitDistribution[h]++);
  
  return { strategy, testSize, numGames, runs, avgHits, bestHits, worstHits, hitDistribution, totalTests: testDraws.length * numGames * runs };
}
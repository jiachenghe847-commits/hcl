/**
 * Numbers-only analysis of the Haven SUS Google Form export. Round 2 (v2 form, built by
 * build-form.gs) is handled here; round 1 (the old form) in round1.mjs. The CLI picks the round
 * from the columns.
 *
 *   node docs/sus-form/analyze.mjs <export.csv>
 *
 * Writes <export>.summary.md (tables) and <export>.scores.csv (one row per participant, for charts).
 * It computes; it does not interpret. Quality flags are reported, never used to drop rows: the
 * report's Method section must state any exclusion the authors choose. Columns are found by the
 * question-title prefixes below, so the export may be in English or Chinese UI.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// ---------- question map (keep in sync with build-form.gs) ----------
const Q = {
  consent: 'Consent / 知情同意',
  code: 'Participant code',
  mode: 'How are you taking part?',
  role: 'Role / 身份',
  year: 'Year of study',
  lang: 'Language you are most comfortable in',
  device: 'Device used for this test',
  priorApp: 'Have you used a mental-health',
  stress: 'How often do you feel stressed',
  aware: 'Do you know how to book',
  seek: 'If you were going through a hard time',
  confusing: 'Was anything confusing',
  effort: 'Overall, how much mental effort',
  see: 'After you book, what can your counsellor see?',
  demanding: 'Which part took the most mental effort?',
  liked: 'What did you like most?',
  frustrating: 'What was most confusing or frustrating?',
  barriers: 'What might stop you from using Haven?',
  explain: 'Please explain your choice above',
};
const TASKS = [1, 2, 3, 4, 5].map((i) => `T${i}. `);
const SUS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `S${i}. `);
const EXTRA = {
  previewClear: 'The sharing preview made it clear',
  stopControl: '"Stop sharing" made me feel',
  predictable: 'I could predict what Haven would do next',
  sosQuick: 'I could find emergency help quickly',
  calm: 'The app felt calm',
};
const DEMOGRAPHICS = ['mode', 'role', 'year', 'lang', 'device', 'priorApp', 'stress', 'aware'];

/** Comprehension check: what the counsellor can see. Exactly these two are correct (CONTRACTS.md S4). */
const SEE_OPTIONS = {
  name: 'Your name /',
  codeTime: 'Your reference code, and the time and type of session',
  checkins: 'Your check-in history',
  shared: 'Items you chose to share',
  withheld: 'Items you marked as not shared',
  stopped: 'Items you stopped sharing',
  exactWords: 'The exact words you typed',
};
const SEE_CORRECT = ['codeTime', 'shared'];

const BARRIER_OPTIONS = {
  noNeed: "I don't feel I need this kind of support right now",
  friends: "I'd rather talk to friends or family",
  inPerson: "I'd rather go to the counselling centre in person",
  privacy: 'I worry about my privacy',
  noAiTrust: "I don't trust AI with this topic",
  noMoreApps: "I don't want to use another app or website",
  nothing: 'Nothing would stop me',
};

const label = (opts, k) => (opts[k] ? `${opts[k].replace(/ \/$/, '')} (${k})` : k);

// ---------- CSV ----------
export function parseCsv(text) {
  const src = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [header = [], ...body] = rows.filter((r) => r.some((f) => f.trim() !== ''));
  return { header, rows: body };
}

// ---------- helpers ----------
export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
export const sd = (a) => (a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1)) : NaN);
export const median = (a) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
const tCrit = (df) => (df <= 30 ? T95[df - 1] : df <= 40 ? 2.021 : df <= 60 ? 2.0 : df <= 120 ? 1.98 : 1.96);

/** Sauro & Lewis (2016) curved grading scale for SUS. */
export function susGrade(score) {
  const scale = [[84.1, 'A+'], [80.8, 'A'], [78.9, 'A-'], [77.2, 'B+'], [74.1, 'B'], [72.6, 'B-'], [71.1, 'C+'], [65.0, 'C'], [62.7, 'C-'], [51.7, 'D']];
  for (const [min, g] of scale) if (score >= min) return g;
  return 'F';
}

export function susScore(items) {
  if (items.length !== 10 || items.some((v) => !(v >= 1 && v <= 5))) return null;
  return items.reduce((s, v, i) => s + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5;
}

/** "2026/12/11 下午2:01:00 GMT+8", "2026/12/11 2:01:00 PM GMT+8", "12/11/2026 14:01:00" → ms, or null. */
export function parseTimestamp(s) {
  const d = s.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/) ?? s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const t = s.match(/(上午|下午|AM|PM)?\s*(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i);
  if (!d || !t) return null;
  const [y, mo, da] = d[1].length === 4 ? [+d[1], +d[2], +d[3]] : [+d[3], +d[1], +d[2]];
  let h = +t[2];
  const half = (t[1] ?? t[5] ?? '').toUpperCase();
  if ((half === 'PM' || half === '下午') && h < 12) h += 12;
  if ((half === 'AM' || half === '上午') && h === 12) h = 0;
  return Date.UTC(y, mo - 1, da, h, +t[3], +t[4]);
}

/** n, mean, SD, median, range, 95% CI (t), grade, count ≥ 68. */
export function susSummary(scores) {
  const n = scores.length;
  const m = mean(scores);
  const half = n > 1 ? (tCrit(n - 1) * sd(scores)) / Math.sqrt(n) : NaN;
  return { n, mean: m, sd: sd(scores), median: median(scores), min: Math.min(...scores), max: Math.max(...scores), ci95: [m - half, m + half], grade: susGrade(m), atOrAbove68: scores.filter((x) => x >= 68).length };
}

/** Per-item raw (1–5) and scored (0–4, higher = better) means over valid SUS rows. */
export function susItemMeans(susRows) {
  return Array.from({ length: 10 }, (_, i) => {
    const raw = susRows.map((r) => r[i]);
    return { item: `S${i + 1}`, rawMean: mean(raw), scoredMean: mean(raw.map((v) => (i % 2 === 0 ? v - 1 : 5 - v))) };
  });
}

/** Quality flags on people {row, sus, score, raw}. Reported, never applied. */
export function susFlags(people) {
  const flags = [];
  const seen = new Map();
  for (const p of people) {
    if (p.score === null) flags.push([p.row, 'missing or invalid SUS answer']);
    else if (p.sus.every((v) => v === p.sus[0])) flags.push([p.row, `straight-lined SUS (all ${p.sus[0]})`]);
    if (p.sus[2] >= 4 && p.sus[1] >= 4) flags.push([p.row, 'agrees both "easy to use" (S3) and "unnecessarily complex" (S2)']);
    if (seen.has(p.raw)) flags.push([p.row, `identical answers to row ${seen.get(p.raw)}`]);
    else seen.set(p.raw, p.row);
  }
  return flags;
}

/** Gaps between submission times, in seconds. */
export function timingOf(timestamps) {
  const times = timestamps.filter((t) => t !== null).sort((a, b) => a - b);
  const gaps = times.slice(1).map((t, i) => (t - times[i]) / 1000);
  return { parsed: times.length, minGapSec: gaps.length ? Math.min(...gaps) : null, within10s: gaps.filter((g) => g < 10).length, first: times[0] ?? null, last: times.at(-1) ?? null };
}

const taskStatus = (v) =>
  v.startsWith('Completed without help') ? 'unaided' : v.startsWith('Completed with help') ? 'helped' : v.startsWith('Did not complete') ? 'failed' : null;

/** Checkbox answers are joined with ", " and options contain commas, so match known options instead of splitting. */
function picks(value, options) {
  const chosen = [];
  let rest = value;
  for (const [key, label] of Object.entries(options)) {
    if (value.includes(label)) {
      chosen.push(key);
      const start = rest.indexOf(label);
      if (start >= 0) {
        // drop the whole option text (label + " / 中文" up to the next ", " or end)
        const end = rest.indexOf(', ', start + label.length);
        rest = rest.slice(0, start) + (end >= 0 ? rest.slice(end + 2) : '');
      }
    }
  }
  const other = rest.replace(/^[,\s]+|[,\s]+$/g, '');
  return { chosen, other };
}

export function countBy(values) {
  const c = new Map();
  for (const v of values) c.set(v, (c.get(v) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]);
}

// ---------- analysis ----------
export function analyze({ header, rows }) {
  const col = (prefix) => header.findIndex((h) => h.trim().startsWith(prefix) || h.includes(prefix));
  const required = { consent: col(Q.consent), sus: SUS.map(col), tasks: TASKS.map(col) };
  const missing = [
    ...(required.consent < 0 ? ['consent'] : []),
    ...SUS.filter((_, i) => required.sus[i] < 0),
    ...TASKS.filter((_, i) => required.tasks[i] < 0),
  ];
  if (missing.length) throw new Error(`Export does not match the v2 form; missing columns: ${missing.join(', ')}`);

  const get = (r, prefix) => {
    const i = col(prefix);
    return i >= 0 ? (r[i] ?? '').trim() : '';
  };
  const total = rows.length;
  const consented = rows.filter((r) => get(r, Q.consent).startsWith('I agree'));

  const people = consented.map((r, idx) => {
    const sus = SUS.map((p) => Number(get(r, p)));
    const see = picks(get(r, Q.see), SEE_OPTIONS).chosen;
    const bar = picks(get(r, Q.barriers), BARRIER_OPTIONS);
    return {
      row: idx + 1,
      code: get(r, Q.code),
      timestamp: parseTimestamp(r[0] ?? ''),
      raw: r.slice(1).join('\u0001'),
      sus,
      score: susScore(sus),
      tasks: TASKS.map((p) => taskStatus(get(r, p))),
      seeChosen: see,
      seeCorrect: see.length === SEE_CORRECT.length && SEE_CORRECT.every((k) => see.includes(k)),
      seeErrors: Object.keys(SEE_OPTIONS).filter((k) => see.includes(k) !== SEE_CORRECT.includes(k)).length,
      effort: Number(get(r, Q.effort)) || null,
      extra: Object.fromEntries(Object.entries(EXTRA).map(([k, p]) => [k, Number(get(r, p)) || null])),
      seek: Number(get(r, Q.seek)) || null,
      demo: Object.fromEntries(DEMOGRAPHICS.map((k) => [k, get(r, Q[k]) || '(blank)'])),
      demanding: get(r, Q.demanding) || '(blank)',
      barriers: bar.chosen,
      barrierOther: bar.other,
      text: { confusing: get(r, Q.confusing), liked: get(r, Q.liked), frustrating: get(r, Q.frustrating), explain: get(r, Q.explain) },
    };
  });

  const scored = people.filter((p) => p.score !== null);
  const scores = scored.map((p) => p.score);
  const flags = susFlags(people);
  const itemMeans = susItemMeans(scored.map((p) => p.sus));

  const tasks = TASKS.map((_, i) => {
    const s = people.map((p) => p.tasks[i]).filter(Boolean);
    const c = (k) => s.filter((x) => x === k).length;
    return { task: `T${i + 1}`, n: s.length, unaided: c('unaided'), helped: c('helped'), failed: c('failed') };
  });

  const seeOptionCounts = Object.keys(SEE_OPTIONS).map((k) => ({
    key: k,
    correct: SEE_CORRECT.includes(k),
    picked: people.filter((p) => p.seeChosen.includes(k)).length,
  }));

  const barrierKeys = [...Object.keys(BARRIER_OPTIONS), 'other'];
  const hasBarrier = (p, k) => (k === 'other' ? p.barrierOther !== '' : p.barriers.includes(k));
  const crossTab = (dim) => {
    const groups = [...new Set(people.map((p) => p.demo[dim]))];
    return {
      groups: groups.map((g) => ({ group: g, n: people.filter((p) => p.demo[dim] === g).length })),
      rows: barrierKeys.map((k) => ({
        barrier: k,
        total: people.filter((p) => hasBarrier(p, k)).length,
        byGroup: groups.map((g) => people.filter((p) => p.demo[dim] === g && hasBarrier(p, k)).length),
      })),
    };
  };

  const stat = (vals) => {
    const v = vals.filter((x) => x !== null && !Number.isNaN(x));
    return { n: v.length, mean: mean(v), sd: sd(v), median: median(v) };
  };

  return {
    total,
    consented: people.length,
    declined: total - people.length,
    sus: susSummary(scores),
    itemMeans,
    tasks,
    comprehension: { n: people.length, allCorrect: people.filter((p) => p.seeCorrect).length, meanErrors: mean(people.map((p) => p.seeErrors)), options: seeOptionCounts },
    effort: stat(people.map((p) => p.effort)),
    extra: Object.fromEntries(Object.keys(EXTRA).map((k) => [k, stat(people.map((p) => p.extra[k]))])),
    seek: stat(people.map((p) => p.seek)),
    demographics: Object.fromEntries(DEMOGRAPHICS.map((k) => [k, countBy(people.map((p) => p.demo[k]))])),
    demanding: countBy(people.map((p) => p.demanding)),
    barriersByStress: crossTab('stress'),
    barriersByAwareness: crossTab('aware'),
    barrierOther: people.filter((p) => p.barrierOther).map((p) => [p.row, p.barrierOther]),
    timing: timingOf(people.map((p) => p.timestamp)),
    flags,
    people,
  };
}

// ---------- output ----------
export const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '–');
export const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '–');
export const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '–');

/** The SUS section, shared by both rounds. */
export function susMarkdown(s, itemMeans) {
  const L = [`## SUS`, '', `| n | Mean | SD | Median | Min | Max | 95% CI | Grade (Sauro & Lewis, 2016) | ≥ 68 |`, `|---|---|---|---|---|---|---|---|---|`];
  L.push(`| ${s.n} | ${f1(s.mean)} | ${f1(s.sd)} | ${f1(s.median)} | ${f1(s.min)} | ${f1(s.max)} | ${f1(s.ci95[0])}–${f1(s.ci95[1])} | ${s.grade} | ${s.atOrAbove68} (${pct(s.atOrAbove68, s.n)}) |`, '');
  L.push(`### Items (raw 1–5 mean; scored 0–4 mean, higher = better)`, '', `| Item | Raw mean | Scored mean |`, `|---|---|---|`);
  itemMeans.forEach((i) => L.push(`| ${i.item} | ${f2(i.rawMean)} | ${f2(i.scoredMean)} |`));
  L.push('');
  return L;
}

export function renderMarkdown(r, source) {
  const L = [];
  L.push(`# Haven SUS export: numbers`, '', `Source: \`${source}\`. Computed by \`docs/sus-form/analyze.mjs\`. **Numbers only**: the interpretation and the report text are the authors' own.`, '');
  L.push(`## Responses`, '', `| Total rows | Consented | Declined consent | Valid SUS |`, `|---|---|---|---|`, `| ${r.total} | ${r.consented} | ${r.declined} | ${r.sus.n} |`, '');
  L.push(`## Data-quality flags (not applied; decide and report any exclusion yourselves)`, '');
  if (r.flags.length) r.flags.forEach(([row, why]) => L.push(`- row ${row}: ${why}`));
  else L.push('- none');
  L.push('', `Timestamps parsed: ${r.timing.parsed}. Shortest gap between submissions: ${r.timing.minGapSec ?? '–'} s; gaps under 10 s: ${r.timing.within10s}. (In a class session several people can finish together; many sub-10 s gaps outside class time need checking.)`, '');
  L.push(...susMarkdown(r.sus, r.itemMeans));
  L.push(`## Tasks`, '', `| Task | n | Without help | With help | Did not complete | Success (with or without help) |`, `|---|---|---|---|---|---|`);
  r.tasks.forEach((t) => L.push(`| ${t.task} | ${t.n} | ${t.unaided} (${pct(t.unaided, t.n)}) | ${t.helped} (${pct(t.helped, t.n)}) | ${t.failed} (${pct(t.failed, t.n)}) | ${pct(t.unaided + t.helped, t.n)} |`));
  const c = r.comprehension;
  L.push('', `## Comprehension: "what can your counsellor see?"`, '', `Exactly right: ${c.allCorrect} / ${c.n} (${pct(c.allCorrect, c.n)}). Mean wrong ticks or misses: ${f2(c.meanErrors)}.`, '', `| Option | Should tick? | Ticked by |`, `|---|---|---|`);
  c.options.forEach((o) => L.push(`| ${label(SEE_OPTIONS, o.key)} | ${o.correct ? 'yes' : 'no'} | ${o.picked} (${pct(o.picked, c.n)}) |`));
  L.push('', `## Other scales`, '', `| Measure | n | Mean | SD | Median |`, `|---|---|---|---|---|`);
  L.push(`| Mental effort (1–9) | ${r.effort.n} | ${f2(r.effort.mean)} | ${f2(r.effort.sd)} | ${f1(r.effort.median)} |`);
  Object.entries(r.extra).forEach(([k, v]) => L.push(`| ${label(EXTRA, k)} (1–5) | ${v.n} | ${f2(v.mean)} | ${f2(v.sd)} | ${f1(v.median)} |`));
  L.push(`| Likely to talk to a counsellor (1–5) | ${r.seek.n} | ${f2(r.seek.mean)} | ${f2(r.seek.sd)} | ${f1(r.seek.median)} |`, '');
  L.push(`## Participants`, '');
  Object.entries(r.demographics).forEach(([k, counts]) => L.push(`- **${k}**: ${counts.map(([v, n]) => `${v} (${n})`).join('; ')}`));
  L.push('', `## Most mentally demanding part`, '');
  r.demanding.forEach(([v, n]) => L.push(`- ${v}: ${n}`));
  for (const [title, t] of [['stress frequency', r.barriersByStress], ['knows how to book counselling', r.barriersByAwareness]]) {
    L.push('', `## What might stop them × ${title}`, '', `| Barrier | All | ${t.groups.map((g) => `${g.group} (n=${g.n})`).join(' | ')} |`, `|---|---|${t.groups.map(() => '---|').join('')}`);
    t.rows.forEach((row) => L.push(`| ${label(BARRIER_OPTIONS, row.barrier)} | ${row.total} | ${row.byGroup.join(' | ')} |`));
  }
  if (r.barrierOther.length) {
    L.push('', `"Other" answers:`);
    r.barrierOther.forEach(([row, txt]) => L.push(`- row ${row}: ${txt}`));
  }
  L.push('', `## Open answers (verbatim, for the authors to read and theme)`, '');
  for (const key of ['confusing', 'liked', 'frustrating', 'explain']) {
    const items = r.people.filter((p) => p.text[key]).map((p) => `- row ${p.row}${p.code ? ` (${p.code})` : ''}: ${p.text[key].replace(/\s+/g, ' ')}`);
    L.push(`### ${key} (${items.length})`, ...(items.length ? items : ['- none']), '');
  }
  return L.join('\n');
}

export function renderScoresCsv(r) {
  const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const head = ['row', 'code', 'sus', ...SUS.map((_, i) => `s${i + 1}`), ...TASKS.map((_, i) => `t${i + 1}`), 'see_correct', 'see_errors', 'effort', ...Object.keys(EXTRA), 'seek', 'stress', 'aware', 'barriers'];
  const lines = r.people.map((p) =>
    [p.row, p.code, p.score ?? '', ...p.sus, ...p.tasks.map((t) => t ?? ''), p.seeCorrect, p.seeErrors, p.effort ?? '', ...Object.keys(EXTRA).map((k) => p.extra[k] ?? ''), p.seek ?? '', p.demo.stress, p.demo.aware, [...p.barriers, ...(p.barrierOther ? ['other'] : [])].join(';')].map(esc).join(','),
  );
  return [head.join(','), ...lines].join('\n') + '\n';
}

// ---------- CLI ----------
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const input = process.argv[2];
  if (!input) {
    console.error('usage: node docs/sus-form/analyze.mjs <export.csv> [<round-1 follow-up.csv>]');
    process.exit(1);
  }
  const parsed = parseCsv(readFileSync(input, 'utf8'));
  // round1.mjs imports this module, so load it after this module has finished evaluating (no top-level await).
  import('./round1.mjs').then((r1) => {
    const round1 = r1.isRound1(parsed.header);
    const result = round1 ? r1.analyzeRound1(parsed) : analyze(parsed);
    const extra = process.argv[3];
    if (extra && !round1) throw new Error('A second file is only for round 1 (the follow-up export).');
    if (extra) r1.mergeSupplement(result, parseCsv(readFileSync(extra, 'utf8')));
    const base = input.replace(/\.csv$/i, '');
    writeFileSync(`${base}.summary.md`, round1 ? r1.renderRound1Markdown(result, input) : renderMarkdown(result, input));
    writeFileSync(`${base}.scores.csv`, round1 ? r1.renderRound1ScoresCsv(result) : renderScoresCsv(result));
    console.log(`${round1 ? 'round 1 (old form)' : 'round 2 (v2 form)'}: n=${result.sus.n} SUS mean=${f1(result.sus.mean)} → ${base}.summary.md, ${base}.scores.csv`);
  });
}

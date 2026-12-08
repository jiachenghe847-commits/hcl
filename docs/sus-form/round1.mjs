/**
 * Round 1: the old Google Form ("Feedback Haven HCI"), filled in on paper and entered into the form
 * in a batch (see docs/SUS-FORM.md). Same ten SUS statements as round 2, but no consent, background
 * or task-outcome questions, and different extra questions. Numbers only; flags are not applied.
 * Run through the analyze.mjs CLI, which picks this module when the columns match the old form.
 */
import { susScore, parseTimestamp, susSummary, susItemMeans, susFlags, timingOf, susMarkdown, countBy, mean, sd, median, f1, f2, pct } from './analyze.mjs';

/** Column title fragments of the old form (titles have inconsistent spacing, hence regexes). */
const SUS = [
  /would like to use Haven frequently/,
  /unnecessarily complex/,
  /Haven was easy to use/,
  /support of a technical person/,
  /well integrated/,
  /too much inconsistency/,
  /learn to use Haven very quickly/,
  /very cumbersome/,
  /felt very confident/,
  /needed to learn a lot/,
];
const Q = {
  effort: /how much mental effort/,
  demanding: /most\s+mentally demanding/,
  cannotSee: /can NOT be seen/,
  privacyFeature: /makes you feel that your privacy/,
  predict: /predict what Haven would do/,
  easily: /Can you do following feature easily/,
  control: /privacy were under your control/,
  reason: /main reason that you are not willing/,
  advice: /other complain or advice/,
};
const SCALES = { effort: 'Overall mental effort (old item 1)', predict: 'Can predict what Haven would do (old item 5)', control: 'Privacy under my control (old item 7)' };
const SINGLE = { demanding: 'Most mentally demanding function (old item 2)', cannotSee: 'Which can NOT be seen by the counsellor? (old item 3, single choice)' };
const MULTI = { privacyFeature: 'Which feature makes you feel your privacy is protected? (old item 4, tick all)', easily: 'Which features can you do easily? (old item 6, tick all)' };
const OPEN = { reason: 'Main reason for not being willing to use Haven', advice: 'Other complaints or advice' };

const find = (header, re) => header.findIndex((h) => re.test(h));

export function isRound1(header) {
  return SUS.every((re) => find(header, re) >= 0) && !header.some((h) => h.startsWith('Consent / 知情同意'));
}

const splitTicks = (v) => v.split(/\s*;\s*|,\s+/).map((x) => x.trim()).filter(Boolean);

export function analyzeRound1({ header, rows }) {
  const missing = SUS.map((re, i) => (find(header, re) < 0 ? `S${i + 1}` : null)).filter(Boolean);
  if (missing.length) throw new Error(`Export does not match the round-1 form; missing columns: ${missing.join(', ')}`);
  const get = (r, re) => {
    const i = find(header, re);
    return i >= 0 ? (r[i] ?? '').trim() : '';
  };
  const num = (v) => (v === '' || Number.isNaN(Number(v)) ? null : Number(v));

  const people = rows.map((r, idx) => {
    const sus = SUS.map((re) => Number(get(r, re)));
    return {
      row: idx + 1,
      submitted: (r[0] ?? '').trim(),
      timestamp: parseTimestamp(r[0] ?? ''),
      raw: r.slice(1).join('\u0001'),
      sus,
      score: susScore(sus),
      scales: Object.fromEntries(Object.keys(SCALES).map((k) => [k, num(get(r, Q[k]))])),
      single: Object.fromEntries(Object.keys(SINGLE).map((k) => [k, get(r, Q[k]) || '(blank)'])),
      multi: Object.fromEntries(Object.keys(MULTI).map((k) => [k, splitTicks(get(r, Q[k]))])),
      text: Object.fromEntries(Object.keys(OPEN).map((k) => [k, get(r, Q[k])])),
    };
  });

  const scored = people.filter((p) => p.score !== null);
  const stat = (vals) => {
    const v = vals.filter((x) => x !== null);
    return { n: v.length, mean: mean(v), sd: sd(v), median: median(v), min: v.length ? Math.min(...v) : NaN, max: v.length ? Math.max(...v) : NaN };
  };

  return {
    round: 1,
    total: people.length,
    sus: susSummary(scored.map((p) => p.score)),
    itemMeans: susItemMeans(scored.map((p) => p.sus)),
    flags: susFlags(people),
    timing: timingOf(people.map((p) => p.timestamp)),
    scales: Object.fromEntries(Object.keys(SCALES).map((k) => [k, stat(people.map((p) => p.scales[k]))])),
    single: Object.fromEntries(Object.keys(SINGLE).map((k) => [k, countBy(people.map((p) => p.single[k]))])),
    multi: Object.fromEntries(Object.keys(MULTI).map((k) => [k, { blank: people.filter((p) => !p.multi[k].length).length, counts: countBy(people.flatMap((p) => p.multi[k])) }])),
    open: Object.fromEntries(Object.keys(OPEN).map((k) => [k, { blank: people.filter((p) => !p.text[k]).length, counts: countBy(people.map((p) => p.text[k]).filter(Boolean)) }])),
    people,
  };
}

const iso = (ms) => (ms === null ? '–' : new Date(ms).toISOString().replace('T', ' ').slice(0, 19));

export function renderRound1Markdown(r, source) {
  const L = [];
  L.push(`# Haven SUS export, round 1 (old form): numbers`, '', `Source: \`${source}\`. Computed by \`docs/sus-form/analyze.mjs\` (round1.mjs). **Numbers only**: the interpretation and the report text are the authors' own.`, '');
  L.push(`The old form had no consent, background or task-outcome questions, so none are reported for this round.`, '');
  L.push(`## Responses`, '', `| Rows | Valid SUS |`, `|---|---|`, `| ${r.total} | ${r.sus.n} |`, '');
  L.push(`## Data-quality flags (not applied; decide and report any exclusion yourselves)`, '');
  if (r.flags.length) r.flags.forEach(([row, why]) => L.push(`- row ${row}: ${why}`));
  else L.push('- none');
  const t = r.timing;
  L.push('', `Submitted between ${iso(t.first)} and ${iso(t.last)} (form clock, as exported). Shortest gap: ${t.minGapSec ?? '–'} s; gaps under 10 s: ${t.within10s} of ${Math.max(t.parsed - 1, 0)}. Gaps this short mean the answers were typed in from paper in a batch, not filled in live: say so in the Method section and keep the paper originals.`, '');
  L.push(...susMarkdown(r.sus, r.itemMeans));
  L.push(`## Other scales (as asked on the old form)`, '', `| Measure | n | Mean | SD | Median | Min | Max |`, `|---|---|---|---|---|---|---|`);
  Object.entries(r.scales).forEach(([k, v]) => L.push(`| ${SCALES[k]} | ${v.n} | ${f2(v.mean)} | ${f2(v.sd)} | ${f1(v.median)} | ${v.min} | ${v.max} |`));
  for (const [k, title] of Object.entries(SINGLE)) {
    L.push('', `## ${title}`, '', `| Answer | n | % of rows |`, `|---|---|---|`);
    r.single[k].forEach(([v, n]) => L.push(`| ${v} | ${n} | ${pct(n, r.total)} |`));
  }
  for (const [k, title] of Object.entries(MULTI)) {
    L.push('', `## ${title}`, '', `| Option | Ticked by | % of rows |`, `|---|---|---|`);
    r.multi[k].counts.forEach(([v, n]) => L.push(`| ${v} | ${n} | ${pct(n, r.total)} |`));
    L.push(`| (nothing ticked) | ${r.multi[k].blank} | ${pct(r.multi[k].blank, r.total)} |`);
  }
  L.push('', `## Open answers (verbatim, identical answers grouped)`, '');
  for (const [k, title] of Object.entries(OPEN)) {
    const o = r.open[k];
    L.push(`### ${title} (${r.total - o.blank} answered, ${o.blank} blank)`, ...(o.counts.length ? o.counts.map(([v, n]) => `- ${v.replace(/\s+/g, ' ')} (×${n})`) : ['- none']), '');
  }
  return L.join('\n');
}

export function renderRound1ScoresCsv(r) {
  const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const head = ['row', 'submitted', 'sus', ...SUS.map((_, i) => `s${i + 1}`), ...Object.keys(SCALES)];
  const lines = r.people.map((p) => [p.row, p.submitted, p.score ?? '', ...p.sus, ...Object.keys(SCALES).map((k) => p.scales[k] ?? '')].map(esc).join(','));
  return [head.join(','), ...lines].join('\n') + '\n';
}

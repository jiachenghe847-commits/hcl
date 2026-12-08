/**
 * Round 1: the old Google Form ("Feedback Haven HCI"), filled in on paper and entered into the form
 * in a batch (see docs/SUS-FORM.md). Same ten SUS statements as round 2, but no consent, background
 * or task-outcome questions, and different extra questions. Numbers only; flags are not applied.
 * Run through the analyze.mjs CLI, which picks this module when the columns match the old form:
 *   node docs/sus-form/analyze.mjs <round1.csv> [<follow-up.csv>]
 * The optional follow-up export (buildRound1Supplement) adds background by paper number = row.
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

// ---------- follow-up form (buildRound1Supplement in build-form.gs) ----------
const SUPP = {
  consent: /^Consent \/ 知情同意/,
  number: /^Paper questionnaire number/,
  stress: /^How often do you feel stressed/,
  aware: /^Do you know how to book/,
  seek: /^If you were going through a hard time/,
};
const BACKGROUND = { stress: 'Stress from study or work', aware: 'Knows how to book campus counselling' };
const NONE = '(no background)';

export function isSupplement(header) {
  return find(header, SUPP.number) >= 0 && find(header, SUPP.stress) >= 0;
}

/**
 * Attaches the follow-up answers to round-1 rows by paper number (= row). Only consenting answers count.
 * A number answered twice keeps the later answer and is flagged; numbers that match no row are flagged.
 */
export function mergeSupplement(r, { header, rows }) {
  const missing = Object.entries(SUPP).filter(([, re]) => find(header, re) < 0).map(([k]) => k);
  if (missing.length) throw new Error(`Export does not match the round-1 follow-up form; missing columns: ${missing.join(', ')}`);
  const get = (row, re) => (row[find(header, re)] ?? '').trim();
  const issues = [];
  let declined = 0;
  const byNumber = new Map();
  rows
    .map((row) => ({ row, t: parseTimestamp(row[0] ?? '') ?? 0 }))
    .sort((a, b) => a.t - b.t)
    .forEach(({ row }) => {
      if (!get(row, SUPP.consent).startsWith('I agree')) return void declined++;
      const n = Number(get(row, SUPP.number));
      if (!Number.isInteger(n) || n < 1 || n > r.total) return void issues.push(`number "${get(row, SUPP.number)}" matches no round-1 row`);
      if (byNumber.has(n)) issues.push(`number ${n} answered more than once; the later answer is used`);
      byNumber.set(n, { stress: get(row, SUPP.stress) || '(blank)', aware: get(row, SUPP.aware) || '(blank)', seek: Number(get(row, SUPP.seek)) || null });
    });
  for (const p of r.people) p.background = byNumber.get(p.row) ?? null;

  const withBg = r.people.filter((p) => p.background);
  const groupOf = (p, dim) => (p.background ? p.background[dim] : NONE);
  const byGroup = (dim) => {
    const groups = [...new Set(r.people.map((p) => groupOf(p, dim)))].sort((a, b) => (a === NONE) - (b === NONE) || a.localeCompare(b));
    const reasons = countBy(r.people.map((p) => p.text.reason || '(blank)')).map(([v]) => v);
    return {
      groups: groups.map((g) => {
        const ps = r.people.filter((p) => groupOf(p, dim) === g);
        const sc = ps.map((p) => p.score).filter((x) => x !== null);
        return { group: g, n: ps.length, susMean: mean(sc) };
      }),
      reasons: reasons.map((v) => ({
        reason: v,
        total: r.people.filter((p) => (p.text.reason || '(blank)') === v).length,
        byGroup: groups.map((g) => r.people.filter((p) => groupOf(p, dim) === g && (p.text.reason || '(blank)') === v).length),
      })),
    };
  };
  const seek = withBg.map((p) => p.background.seek).filter((x) => x !== null);
  r.supplement = {
    responses: rows.length,
    declined,
    matched: withBg.length,
    issues,
    seek: { n: seek.length, mean: mean(seek), sd: sd(seek), median: median(seek) },
    byStress: byGroup('stress'),
    byAware: byGroup('aware'),
  };
  return r;
}

function supplementMarkdown(s, total) {
  const L = ['', `## Background added by round-1 respondents (follow-up form)`, ''];
  L.push(`| Follow-up responses | Declined consent | Matched to a round-1 row | Round-1 rows without background |`, `|---|---|---|---|`);
  L.push(`| ${s.responses} | ${s.declined} | ${s.matched} | ${total - s.matched} |`, '');
  if (s.declined) L.push(`${s.declined} people declined in the follow-up. The form cannot tell which paper they filled in: ask them, and do not use their paper answers.`, '');
  if (s.issues.length) L.push('Issues:', ...s.issues.map((i) => `- ${i}`), '');
  L.push(`Likely to talk to a counsellor (1–5): n = ${s.seek.n}, mean ${f2(s.seek.mean)}, SD ${f2(s.seek.sd)}, median ${f1(s.seek.median)}.`, '');
  for (const [title, t] of [[BACKGROUND.stress, s.byStress], [BACKGROUND.aware, s.byAware]]) {
    L.push(`### SUS by: ${title}`, '', `| Group | n | SUS mean |`, `|---|---|---|`);
    t.groups.forEach((g) => L.push(`| ${g.group} | ${g.n} | ${f1(g.susMean)} |`));
    L.push('', `### Main reason for not using Haven (verbatim) × ${title}`, '', `| Answer | All | ${t.groups.map((g) => `${g.group} (n=${g.n})`).join(' | ')} |`, `|---|---|${t.groups.map(() => '---|').join('')}`);
    t.reasons.forEach((x) => L.push(`| ${x.reason.replace(/\|/g, '/')} | ${x.total} | ${x.byGroup.join(' | ')} |`));
    L.push('');
  }
  L.push('Groups are small: describe, do not claim causes.');
  return L;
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
  if (r.supplement) L.push(...supplementMarkdown(r.supplement, r.total));
  return L.join('\n');
}

export function renderRound1ScoresCsv(r) {
  const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const bg = Boolean(r.supplement);
  const head = ['row', 'submitted', 'sus', ...SUS.map((_, i) => `s${i + 1}`), ...Object.keys(SCALES), ...(bg ? ['stress', 'aware', 'seek'] : [])];
  const lines = r.people.map((p) =>
    [p.row, p.submitted, p.score ?? '', ...p.sus, ...Object.keys(SCALES).map((k) => p.scales[k] ?? ''), ...(bg ? [p.background?.stress ?? '', p.background?.aware ?? '', p.background?.seek ?? ''] : [])].map(esc).join(','),
  );
  return [head.join(','), ...lines].join('\n') + '\n';
}

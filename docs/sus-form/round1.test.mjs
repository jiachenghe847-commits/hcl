// Spec for round1.mjs (old form). Run: node --test "docs/sus-form/*.test.mjs"
// The export is built in memory from the old form's real column titles; the rows are test inputs, not data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, analyze } from './analyze.mjs';
import { isRound1, analyzeRound1, renderRound1Markdown, renderRound1ScoresCsv, isSupplement, mergeSupplement } from './round1.mjs';

const HEADER = [
  'Timestamp',
  '1.  I think that I would like to use Haven frequently/ 我愿意经常使用 Haven',
  '2.  I found Haven unnecessarily complex/ 我觉得 Haven 没有必要地复杂',
  '3. I thought Haven was easy to use/ 我觉得 Haven 很容易使用',
  '4.  I think that I would need the support of a technical person to be able to use Haven/ 我认为我需要技术人员的帮助才能使用 Haven',
  '5.  I found the various functions in Haven were well integrated/ 我觉得 Haven 里的各项功能整合得很好',
  '6.  I thought there was too much inconsistency in Haven/ 我觉得 Haven 里有太多不一致的地方',
  '7.  I would imagine that most people would learn to use Haven very quickly/ 我想大多数人会很快学会使用 Haven',
  '8. I found Haven very cumbersome to use/ 我觉得 Haven 用起来非常笨拙',
  '9.  I felt very confident using Haven/ 使用 Haven 时我感到很有信心',
  '10.  I needed to learn a lot of things before I could get going with Haven/ 在能够顺利上手 Haven 之前，我需要学习很多东西',
  '1. Overall, how much mental effort do you think it takes to use Haven? /  整体上，你觉得使用Haven时，需要花费的脑力有多大？',
  '2. Which function did you think to be the most  mentally demanding? / 你觉得哪个功能最费脑？',
  '3. If you make a reservation, which in following can NOT be seen by consultation?/ 下列信息类型中，咨询师看不见的是？',
  '4. Which feature makes you feel that your privacy is fully protected? /  哪个功能让你觉得隐私充分受到了保护？',
  '5. How much do you believe that you can predict what Haven would do?/',
  '6. Can you do following feature easily?',
  '7. How much do you sure that your privacy were under your control? / 使用时，你觉得你对个人信息的掌控在什么水平？',
  'What is the main reason that you are not willing to use Haven',
  'Do you have any other complain or advice on Haven?',
];
const row = (ts, sus, effort, demanding, privacy, predict, easily, control, reason, advice) =>
  [ts, ...sus.map(String), effort, demanding, 'withheld item', privacy, predict, easily, control, reason, advice];
const csv = (rows) => [HEADER, ...rows].map((r) => r.map((f) => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\r\n');

const EXPORT = csv([
  row('2026/12/01 10:00:00 AM GMT+8', [4, 2, 4, 2, 4, 2, 4, 2, 4, 2], '3', 'SOS', 'Agent Trace;Consent Revocation and Disclosure Preview', '4', 'Find SOS', '4', 'unnecessary', ''),
  row('2026/12/01 10:00:02 AM GMT+8', [5, 1, 5, 1, 5, 1, 5, 1, 5, 1], '', 'SOS', 'Neither', '', 'Find SOS;Mark privacy', '5', 'unnecessary', 'a, b'),
  row('2026/12/01 10:05:00 AM GMT+8', [3, 4, 4, 2, 3, 2, 3, 2, 3, 2], '6', '', '', '2', '', '', '', ''),
]);
const parsed = parseCsv(EXPORT);
const r = analyzeRound1(parsed);

test('old export is recognised as round 1; v2 analyze refuses it', () => {
  assert.equal(isRound1(parsed.header), true);
  assert.throws(() => analyze(parsed), /missing columns/);
  assert.equal(isRound1(['Timestamp', 'Consent / 知情同意', 'S1. x']), false);
});

test('SUS over all rows, same scoring as round 2', () => {
  assert.equal(r.total, 3);
  assert.deepEqual(r.people.map((p) => p.score), [75, 100, 60]);
  assert.equal(r.sus.n, 3);
  assert.ok(Math.abs(r.sus.mean - 235 / 3) < 1e-9);
});

test('blank scale answers are left out, not counted as 0', () => {
  assert.equal(r.scales.effort.n, 2);
  assert.equal(r.scales.effort.mean, 4.5);
  assert.equal(r.scales.control.n, 2);
});

test('tick-all answers split on ";" and counted per option', () => {
  const privacy = Object.fromEntries(r.multi.privacyFeature.counts);
  assert.equal(privacy['Agent Trace'], 1);
  assert.equal(privacy['Neither'], 1);
  assert.equal(r.multi.privacyFeature.blank, 1);
  assert.deepEqual(r.people[1].multi.easily, ['Find SOS', 'Mark privacy']);
});

test('open answers are grouped verbatim; flags and timing reported', () => {
  assert.deepEqual(r.open.reason.counts, [['unnecessary', 2]]);
  assert.equal(r.open.advice.blank, 2);
  assert.ok(r.flags.some(([row, why]) => row === 3 && why.includes('(S3)')));
  assert.equal(r.timing.within10s, 1);
});

test('outputs render', () => {
  const md = renderRound1Markdown(r, 'test');
  assert.match(md, /\| 3 \| 78\.3 \|/);
  assert.match(md, /- unnecessary \(×2\)/);
  const lines = renderRound1ScoresCsv(r).trim().split('\n');
  assert.equal(lines.length, 4);
  assert.match(lines[1], /^1,2026\/12\/01 10:00:00 AM GMT\+8,75,/);
});

// ---------- follow-up form: background added by the same people, matched by paper number ----------
const SUPP_HEADER = [
  '时间戳记',
  'Consent / 知情同意',
  'Paper questionnaire number / 纸质问卷编号',
  'How often do you feel stressed by study or work? / 你多常因为学习或工作感到压力？',
  'Do you know how to book the campus counselling service? / 你知道怎么预约学校的心理咨询服务吗？',
  'If you were going through a hard time, how likely would you be to talk to a counsellor? / 如果你遇到困难时期，你有多大可能去找咨询师聊？',
];
const AGREE = 'I agree / 我同意';
const SUPP = [SUPP_HEADER, ...[
  ['2026/12/09 上午10:00:00 GMT+8', AGREE, '1', 'Rarely / 很少', 'Yes, I know how / 知道怎么约', '2'],
  ['2026/12/09 上午10:01:00 GMT+8', AGREE, '2', 'Often / 经常', 'I did not know it existed / 不知道有这个服务', '4'],
  ['2026/12/09 上午10:05:00 GMT+8', AGREE, '2', 'Almost always / 几乎总是', 'I did not know it existed / 不知道有这个服务', '5'],
  ['2026/12/09 上午10:06:00 GMT+8', 'I do not agree / 我不同意', '', '', '', ''],
  ['2026/12/09 上午10:07:00 GMT+8', AGREE, '99', 'Often / 经常', 'Yes, I know how / 知道怎么约', '3'],
]].map((r) => r.map((f) => `"${f}"`).join(',')).join('\r\n');

test('follow-up export is recognised and merged by paper number', () => {
  const supp = parseCsv(SUPP);
  assert.equal(isSupplement(supp.header), true);
  assert.equal(isSupplement(parsed.header), false);
  const m = mergeSupplement(analyzeRound1(parseCsv(EXPORT)), supp);
  assert.equal(m.supplement.matched, 2);
  assert.equal(m.supplement.declined, 1);
  assert.equal(m.people[0].background.stress, 'Rarely / 很少');
  assert.equal(m.people[1].background.stress, 'Almost always / 几乎总是', 'later answer wins');
  assert.equal(m.people[2].background, null, 'no follow-up: left empty, never filled in');
  assert.equal(m.supplement.issues.length, 2);
  assert.equal(m.supplement.seek.mean, 3.5);
  const unnecessary = m.supplement.byStress.reasons.find((x) => x.reason === 'unnecessary');
  assert.equal(unnecessary.total, 2);
  const groups = m.supplement.byStress.groups.map((g) => g.group);
  assert.equal(groups.at(-1), '(no background)');
  assert.equal(unnecessary.byGroup[groups.indexOf('Rarely / 很少')], 1);
  const md = renderRound1Markdown(m, 'test');
  assert.match(md, /## Background added by round-1 respondents/);
  assert.match(md, /\| 5 \| 1 \| 2 \| 1 \|/);
  assert.match(renderRound1ScoresCsv(m).split('\n')[0], /,stress,aware,seek$/);
});

test('wrong second file is refused', () => {
  assert.throws(() => mergeSupplement(analyzeRound1(parseCsv(EXPORT)), parsed), /follow-up form; missing columns/);
});

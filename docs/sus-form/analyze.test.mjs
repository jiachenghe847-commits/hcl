// Spec for analyze.mjs. Run: node --test docs/sus-form/analyze.test.mjs
// The export is built in memory from the real v2 question titles; these rows are test inputs, not data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, analyze, renderMarkdown, renderScoresCsv, susScore, susGrade, parseTimestamp } from './analyze.mjs';

const H = {
  ts: '时间戳记',
  consent: 'Consent / 知情同意',
  code: 'Participant code (optional) / 参与者编号（选填）',
  mode: 'How are you taking part? / 你是怎样参加测试的？',
  role: 'Role / 身份',
  year: 'Year of study / 年级',
  lang: 'Language you are most comfortable in / 最习惯使用的语言',
  device: 'Device used for this test / 本次测试使用的设备',
  prior: 'Have you used a mental-health or wellbeing app before? / 你以前用过心理健康或身心健康类 App 吗？',
  stress: 'How often do you feel stressed by study or work? / 你多常因为学习或工作感到压力？',
  aware: 'Do you know how to book the campus counselling service? / 你知道怎么预约学校的心理咨询服务吗？',
  seek: 'If you were going through a hard time, how likely would you be to talk to a counsellor? / 如果你遇到困难时期，你有多大可能去找咨询师聊？',
  t: [1, 2, 3, 4, 5].map((i) => `T${i}. task text\n中文任务`),
  confusing: 'Was anything confusing during the tasks? (optional) / 做任务时有没有让你困惑的地方？（选填）',
  s: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `S${i}. statement ${i}`),
  effort: 'Overall, how much mental effort did using Haven take? / 整体来说，使用 Haven 需要花多少脑力？',
  see: 'After you book, what can your counsellor see? Tick all that apply. / 预约后，咨询师能看到哪些内容？请勾选所有正确项。',
  l1: 'The sharing preview made it clear what my counsellor would see. / 共享预览让我清楚咨询师会看到什么。',
  l2: '"Stop sharing" made me feel in control of my information. / “停止共享”让我觉得能掌控自己的信息。',
  l3: 'I could predict what Haven would do next. / 我能预料 Haven 接下来会做什么。',
  l4: 'I could find emergency help quickly. / 我能很快找到紧急求助。',
  l5: 'The app felt calm rather than stressful. / 这个 App 让人感到平静，而不是有压力。',
  demanding: 'Which part took the most mental effort? / 哪个部分最费脑？',
  liked: 'What did you like most? (optional) / 你最喜欢哪一点？（选填）',
  frustrating: 'What was most confusing or frustrating? (optional) / 哪里最让你困惑或烦恼？（选填）',
  barriers: 'What might stop you from using Haven? Tick all that apply. / 什么可能让你不用 Haven？请勾选所有符合的。',
  explain: 'Please explain your choice above (optional) / 请具体说说上面的选择（选填）',
};
const HEADER = [H.ts, H.consent, H.code, H.mode, H.role, H.year, H.lang, H.device, H.prior, H.stress, H.aware, H.seek, ...H.t, H.confusing, ...H.s, H.effort, H.see, H.l1, H.l2, H.l3, H.l4, H.l5, H.demanding, H.liked, H.frustrating, H.barriers, H.explain];

const OK = 'Completed without help / 独立完成';
const HELP = 'Completed with help / 求助后完成';
const FAIL = 'Did not complete / 没有完成';
const SEE = {
  name: 'Your name / 你的姓名',
  codeTime: 'Your reference code, and the time and type of session / 预约编号、时间和咨询方式',
  shared: 'Items you chose to share, in their summarised form / 你选择共享的条目（概括后的版本）',
};
const BAR = {
  noNeed: "I don't feel I need this kind of support right now / 我目前不觉得需要这类支持",
  privacy: 'I worry about my privacy / 我担心隐私',
  noAi: "I don't trust AI with this topic / 在这类话题上我不信任 AI",
  nothing: 'Nothing would stop me / 没有什么会让我不用',
};

function row({ ts, consent = 'I agree / 我同意', code = '', stress = 'Sometimes / 有时', aware = 'Yes, I know how / 知道怎么约', tasks, sus, effort, see, barriers, liked = '' }) {
  if (consent !== 'I agree / 我同意') return [ts, consent, ...Array(HEADER.length - 2).fill('')];
  return [ts, consent, code, 'On my own / 我自己完成', 'Student / 学生', 'Year 2 / 大二', '中文', 'iPhone', 'No / 没用过', stress, aware, '3', ...tasks, '', ...sus.map(String), String(effort), see.join(', '), '4', '4', '3', '5', '4', 'SOS', liked, '', barriers.join(', '), ''];
}
const csv = (rows) => [HEADER, ...rows].map((r) => r.map((f) => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\r\n');

const EXPORT = csv([
  row({ ts: '2026/12/11 下午2:00:00 GMT+8', code: 'P01', stress: 'Rarely / 很少', tasks: [OK, OK, OK, OK, OK], sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2], effort: 3, see: [SEE.codeTime, SEE.shared], barriers: [BAR.noNeed], liked: 'calm colours, "simple"' }),
  row({ ts: '2026/12/11 下午2:01:00 GMT+8', stress: 'Often / 经常', tasks: [OK, HELP, OK, OK, OK], sus: [5, 1, 5, 1, 5, 1, 5, 1, 5, 1], effort: 4, see: [SEE.codeTime], barriers: [BAR.nothing] }),
  row({ ts: '2026/12/11 2:02:00 PM GMT+8', stress: 'Often / 经常', tasks: [OK, FAIL, OK, OK, OK], sus: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], effort: 5, see: [SEE.codeTime, SEE.shared, SEE.name], barriers: [BAR.privacy, BAR.noAi] }),
  row({ ts: '2026/12/11 2:02:03 PM GMT+8', stress: 'Rarely / 很少', aware: 'I did not know it existed / 不知道有这个服务', tasks: [OK, OK, OK, OK, FAIL], sus: [2, 4, 2, 4, 2, 4, 2, 4, 2, 4], effort: 6, see: [SEE.shared, SEE.codeTime], barriers: [BAR.noNeed, 'my own reason'] }),
  row({ ts: '2026/12/11 2:05:00 PM GMT+8', consent: 'I do not agree / 我不同意' }),
]);

const r = analyze(parseCsv(EXPORT));

test('SUS scoring follows Brooke (odd: x-1, even: 5-x, ×2.5)', () => {
  assert.equal(susScore([4, 2, 4, 2, 4, 2, 4, 2, 4, 2]), 75);
  assert.equal(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
  assert.equal(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3]), null, 'nine items is invalid');
  assert.equal(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 0]), null, 'out of range is invalid');
});

test('grade uses the Sauro & Lewis curve, so 67.5 is a C, not "poor"', () => {
  assert.equal(susGrade(67.5), 'C');
  assert.equal(susGrade(68), 'C');
  assert.equal(susGrade(85), 'A+');
  assert.equal(susGrade(51.6), 'F');
});

test('declined consent is counted but excluded', () => {
  assert.equal(r.total, 5);
  assert.equal(r.consented, 4);
  assert.equal(r.declined, 1);
});

test('SUS summary over consenting rows', () => {
  assert.equal(r.sus.n, 4);
  assert.equal(r.sus.mean, 62.5);
  assert.equal(r.sus.median, 62.5);
  assert.ok(Math.abs(r.sus.sd - 32.27) < 0.01);
  assert.equal(r.sus.atOrAbove68, 2);
});

test('task outcomes per task', () => {
  assert.deepEqual(r.tasks[1], { task: 'T2', n: 4, unaided: 2, helped: 1, failed: 1 });
  assert.deepEqual(r.tasks[4], { task: 'T5', n: 4, unaided: 3, helped: 0, failed: 1 });
});

test('comprehension: options containing commas are matched whole, order does not matter', () => {
  assert.equal(r.comprehension.allCorrect, 2);
  assert.deepEqual(r.people.map((p) => p.seeErrors), [0, 1, 1, 0]);
});

test('barriers: known options, "other" text, and cross-tab by stress', () => {
  assert.deepEqual(r.people[3].barriers, ['noNeed']);
  assert.equal(r.people[3].barrierOther, 'my own reason');
  const noNeed = r.barriersByStress.rows.find((x) => x.barrier === 'noNeed');
  const rarely = r.barriersByStress.groups.findIndex((g) => g.group === 'Rarely / 很少');
  assert.equal(noNeed.total, 2);
  assert.equal(noNeed.byGroup[rarely], 2);
});

test('quality flags are reported, not applied', () => {
  assert.ok(r.flags.some(([row, why]) => row === 3 && why.startsWith('straight-lined')));
  assert.equal(r.sus.n, 4, 'flagged row still counted');
  assert.equal(r.timing.within10s, 1);
});

test('timestamps in Chinese and English UI', () => {
  assert.equal(parseTimestamp('2026/12/11 下午2:00:00 GMT+8'), parseTimestamp('2026/12/11 2:00:00 PM GMT+8'));
  assert.equal(parseTimestamp('2026/12/11 上午12:30:00'), Date.UTC(2026, 11, 11, 0, 30, 0));
  assert.equal(parseTimestamp('not a time'), null);
});

test('wrong export (e.g. the old form or a mock file) is refused', () => {
  assert.throws(() => analyze(parseCsv('respondent_id,sus_1\nMOCK-01,4')), /missing columns/);
});

test('outputs render and escape quotes/commas', () => {
  const md = renderMarkdown(r, 'test');
  assert.match(md, /\| 4 \| 62\.5 \| 32\.3 \| 62\.5 \|/);
  assert.match(md, /calm colours, "simple"/);
  const scores = renderScoresCsv(r).trim().split('\n');
  assert.equal(scores.length, 5);
  assert.match(scores[1], /^1,P01,75,/);
});

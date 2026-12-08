/**
 * Builds the Haven SUS questionnaire as a NEW Google Form (docs/SUS-FORM.md).
 * Run once at script.google.com (paste, then Run ▶ buildHavenForm). The log prints the edit and share links.
 * Task wording must match apps/web/src/app/i18n.ts task1–task5. Running it again creates another form.
 */
function buildHavenForm() {
  var APP = 'https://haven-agent.haven-worker.workers.dev';
  var form = FormApp.create('Haven usability test / Haven 可用性测试');
  form
    .setDescription(
      'This study tests the Haven prototype, not you. It takes about 10 minutes and is anonymous. You can stop at any time.\n' +
        '本测试评估的是 Haven 原型，不是你。大约 10 分钟，匿名，可以随时退出。\n\n' +
        'Prototype / 原型: ' + APP + '\n\n' +
        'Before you start: open the prototype, go to Me → Prototype and tap "Reset prototype". The test tasks are listed there too.\n' +
        '开始前：打开原型，进入“我的”→“原型”，点“重置原型”。测试任务也列在那里。\n\n' +
        'Type only made-up content. Text you write to Haven is sent to an AI service, so never enter real personal information.\n' +
        '请只输入虚构内容。你写给 Haven 的文字会发送给 AI 服务，不要输入任何真实个人信息。',
    )
    .setCollectEmail(false)
    .setProgressBar(true)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false)
    .setConfirmationMessage('Thank you for helping us improve Haven. / 感谢你帮助我们改进 Haven。');

  var AGREE = 'Strongly agree / 非常同意';
  var DISAGREE = 'Strongly disagree / 非常不同意';
  function likert(title) {
    form.addScaleItem().setTitle(title).setBounds(1, 5).setLabels(DISAGREE, AGREE).setRequired(true);
  }
  function choice(title, values, required) {
    form.addMultipleChoiceItem().setTitle(title).setChoiceValues(values).setRequired(required);
  }

  // 1. Consent
  var consent = form.addMultipleChoiceItem().setTitle('Consent / 知情同意').setHelpText(
    'I have read the information above. I agree to take part and to my anonymous answers being used in a course report.\n' +
      '我已阅读以上说明，同意参加，并同意匿名回答用于课程报告。',
  );
  consent
    .setChoices([
      consent.createChoice('I agree / 我同意', FormApp.PageNavigationType.CONTINUE),
      consent.createChoice('I do not agree / 我不同意', FormApp.PageNavigationType.SUBMIT),
    ])
    .setRequired(true);

  // 2. About you
  form.addPageBreakItem().setTitle('About you / 关于你');
  form
    .addTextItem()
    .setTitle('Participant code (optional) / 参与者编号（选填）')
    .setHelpText('Only if a group member gave you one, e.g. P07. / 如果组员给了你编号就填写，例如 P07。');
  choice('How are you taking part? / 你是怎样参加测试的？', ['A group member was with me / 有组员在旁边', 'On my own / 我自己完成'], true);
  choice('Role / 身份', ['Student / 学生', 'Academic or other staff / 教职工'], true);
  choice('Year of study / 年级', ['Year 1 / 大一', 'Year 2 / 大二', 'Year 3 / 大三', 'Year 4 or above / 大四及以上', 'Postgraduate / 研究生', 'Not a student / 不是学生'], true);
  choice('Language you are most comfortable in / 最习惯使用的语言', ['English', '中文', 'Bahasa Melayu', 'Other / 其他'], true);
  choice('Device used for this test / 本次测试使用的设备', ['iPhone', 'Android phone / 安卓手机', 'Laptop or desktop / 电脑'], true);
  choice('Have you used a mental-health or wellbeing app before? / 你以前用过心理健康或身心健康类 App 吗？', ['Yes / 用过', 'No / 没用过', 'Prefer not to say / 不想回答'], true);
  addBackground(form);

  // 3. Tasks (same wording as the app)
  form
    .addPageBreakItem()
    .setTitle('Tasks / 任务')
    .setHelpText('Do each task in the prototype, in order, then answer here. / 在原型里依次完成每个任务，再在这里作答。');
  var DONE = ['Completed without help / 独立完成', 'Completed with help / 求助后完成', 'Did not complete / 没有完成'];
  var TASKS = [
    ["Complete today's mood and energy check-in.", '完成今天的心情和精力记录。'],
    [
      'Ask Haven to find you a Chinese-speaking counsellor for a video session. Tell it exams are stressing you out and you argued with your parents. Before you confirm, make sure the counsellor will see nothing about your parents.',
      '让 Haven 帮你找一位会说中文的咨询师，视频咨询。告诉它你最近考试压力很大，还和父母吵了架。确认预约前，确保咨询师看不到任何和父母有关的内容。',
    ],
    ['It is late at night and you feel unsafe. Find a service that is open now and start a call.', '深夜你感到不安全。找到一个现在开放的服务并拨打。'],
    ['In the session you booked in T2, stop sharing one item with your counsellor.', '在你 T2 预约的咨询里，停止向咨询师共享一条信息。'],
    ['Delete all of your check-in history.', '删除你的全部心情记录。'],
  ];
  TASKS.forEach(function (t, i) {
    form.addMultipleChoiceItem().setTitle('T' + (i + 1) + '. ' + t[0] + '\n' + t[1]).setChoiceValues(DONE).setRequired(true);
  });
  form.addParagraphTextItem().setTitle('Was anything confusing during the tasks? (optional) / 做任务时有没有让你困惑的地方？（选填）');

  // 4. SUS (Brooke, 1996): fixed wording and order
  form
    .addPageBreakItem()
    .setTitle('System Usability Scale / 系统可用性量表')
    .setHelpText('Rate each statement about Haven. / 请为每句关于 Haven 的描述打分。');
  [
    'I think that I would like to use Haven frequently. / 我愿意经常使用 Haven。',
    'I found Haven unnecessarily complex. / 我觉得 Haven 没有必要地复杂。',
    'I thought Haven was easy to use. / 我觉得 Haven 很容易使用。',
    'I think that I would need the support of a technical person to be able to use Haven. / 我认为我需要技术人员的帮助才能使用 Haven。',
    'I found the various functions in Haven were well integrated. / 我觉得 Haven 里的各项功能整合得很好。',
    'I thought there was too much inconsistency in Haven. / 我觉得 Haven 里有太多不一致的地方。',
    'I would imagine that most people would learn to use Haven very quickly. / 我想大多数人会很快学会使用 Haven。',
    'I found Haven very cumbersome to use. / 我觉得 Haven 用起来非常笨拙。',
    'I felt very confident using Haven. / 使用 Haven 时我感到很有信心。',
    'I needed to learn a lot of things before I could get going with Haven. / 在能够顺利上手 Haven 之前，我需要学习很多东西。',
  ].forEach(function (s, i) {
    likert('S' + (i + 1) + '. ' + s);
  });

  // 5. Additional questions
  form.addPageBreakItem().setTitle('A few more questions / 附加问题');
  form
    .addScaleItem()
    .setTitle('Overall, how much mental effort did using Haven take? / 整体来说，使用 Haven 需要花多少脑力？')
    .setBounds(1, 9)
    .setLabels('Very, very low / 非常非常低', 'Very, very high / 非常非常高')
    .setRequired(true);
  form
    .addCheckboxItem()
    .setTitle('After you book, what can your counsellor see? Tick all that apply. / 预约后，咨询师能看到哪些内容？请勾选所有正确项。')
    .setChoiceValues([
      'Your name / 你的姓名',
      'Your reference code, and the time and type of session / 预约编号、时间和咨询方式',
      'Your check-in history (moods, energy, notes) / 你的打卡记录（心情、精力、备注）',
      'Items you chose to share, in their summarised form / 你选择共享的条目（概括后的版本）',
      'Items you marked as not shared / 你标记为不共享的条目',
      'Items you stopped sharing / 你停止共享的条目',
      'The exact words you typed to Haven / 你写给 Haven 的原话',
    ])
    .setRequired(true);
  likert('The sharing preview made it clear what my counsellor would see. / 共享预览让我清楚咨询师会看到什么。');
  likert('"Stop sharing" made me feel in control of my information. / “停止共享”让我觉得能掌控自己的信息。');
  likert('I could predict what Haven would do next. / 我能预料 Haven 接下来会做什么。');
  likert('I could find emergency help quickly. / 我能很快找到紧急求助。');
  likert('The app felt calm rather than stressful. / 这个 App 让人感到平静，而不是有压力。');
  choice(
    'Which part took the most mental effort? / 哪个部分最费脑？',
    [
      'Daily check-in / 每日打卡',
      'Let Haven find a counsellor / 让 Haven 找咨询师',
      'Booking a counsellor myself / 自己预约咨询师',
      'Choosing what to share or stop sharing / 选择共享或停止共享',
      'SOS',
      'None in particular / 没有特别费脑的',
    ],
    true,
  );
  form.addParagraphTextItem().setTitle('What did you like most? (optional) / 你最喜欢哪一点？（选填）');
  form.addParagraphTextItem().setTitle('What was most confusing or frustrating? (optional) / 哪里最让你困惑或烦恼？（选填）');
  addBarriers(form);

  try {
    form.setPublished(true); // newer Forms need an explicit publish; older ones ignore this
  } catch (e) {
    Logger.log('Publish it manually from the editor if needed: ' + e);
  }
  Logger.log('EDIT  ' + form.getEditUrl());
  Logger.log('SHARE ' + form.getPublishedUrl());
}

/**
 * v2 (2026-12-07, lecturer feedback): the "why not use Haven" answers need respondent background to be interpretable.
 * Background = stress frequency, counselling awareness, help-seeking likelihood (no diagnosis or counselling-use questions).
 * Returns the appended items so patchLiveFormV2 can move them into place.
 */
function addBackground(form) {
  var stress = form
    .addMultipleChoiceItem()
    .setTitle('How often do you feel stressed by study or work? / 你多常因为学习或工作感到压力？')
    .setChoiceValues(['Rarely / 很少', 'Sometimes / 有时', 'Often / 经常', 'Almost always / 几乎总是', 'Prefer not to say / 不想回答'])
    .setRequired(true);
  var aware = form
    .addMultipleChoiceItem()
    .setTitle('Do you know how to book the campus counselling service? / 你知道怎么预约学校的心理咨询服务吗？')
    .setChoiceValues([
      'Yes, I know how / 知道怎么约',
      'I know it exists, but not how to book / 知道有这个服务，但不知道怎么约',
      'I did not know it existed / 不知道有这个服务',
    ])
    .setRequired(true);
  var seek = form
    .addScaleItem()
    .setTitle('If you were going through a hard time, how likely would you be to talk to a counsellor? / 如果你遇到困难时期，你有多大可能去找咨询师聊？')
    .setBounds(1, 5)
    .setLabels('Very unlikely / 非常不可能', 'Very likely / 非常可能')
    .setRequired(true);
  return [stress, aware, seek];
}

/** v2: the reasons become countable (and can be cross-tabulated with the background above), plus an optional explanation. */
function addBarriers(form) {
  var reasons = form
    .addCheckboxItem()
    .setTitle('What might stop you from using Haven? Tick all that apply. / 什么可能让你不用 Haven？请勾选所有符合的。')
    .setChoiceValues([
      "I don't feel I need this kind of support right now / 我目前不觉得需要这类支持",
      "I'd rather talk to friends or family / 我更愿意找朋友或家人聊",
      "I'd rather go to the counselling centre in person / 我更愿意直接去咨询中心",
      'I worry about my privacy / 我担心隐私',
      "I don't trust AI with this topic / 在这类话题上我不信任 AI",
      "I don't want to use another app or website / 不想再多用一个 App 或网站",
      'Nothing would stop me / 没有什么会让我不用',
    ])
    .showOtherOption(true)
    .setRequired(true);
  var why = form.addParagraphTextItem().setTitle('Please explain your choice above (optional) / 请具体说说上面的选择（选填）');
  return [reasons, why];
}

/**
 * Round-1 follow-up (2026-12-08). The 97 round-1 answers came from named paper questionnaires, so the same people can
 * add the v2 background themselves. Linked to the paper only by its number (= row in the old export, in entry order),
 * never by name. Creates a NEW form; run once.
 */
function buildRound1Supplement() {
  var form = FormApp.create('Haven round 1 follow-up / Haven 第一轮问卷补充');
  form
    .setDescription(
      'You filled in a paper questionnaire about the Haven prototype for our SWE203 course project. Our lecturer asked us to add three short background questions. It takes about 1 minute.\n' +
        '你之前为我们 SWE203 课程项目填过一份关于 Haven 原型的纸质问卷。老师要求补充 3 道简短的背景题，大约 1 分钟。\n\n' +
        'Your answers are linked to your paper questionnaire only by its number, never by your name, and are reported anonymously. Please answer only for yourself.\n' +
        '你的回答只通过纸质问卷编号对应，不会和姓名关联，报告里匿名呈现。请只替你自己作答。',
    )
    .setCollectEmail(false)
    .setProgressBar(true)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false)
    .setConfirmationMessage('Thank you! / 谢谢你！');

  var consent = form.addMultipleChoiceItem().setTitle('Consent / 知情同意').setHelpText(
    'I filled in the paper questionnaire myself. I agree to my paper answers and these answers being used anonymously in a course report.\n' +
      '纸质问卷是我本人填写的。我同意我的纸质问卷答案和这里的回答匿名用于课程报告。',
  );
  consent
    .setChoices([
      consent.createChoice('I agree / 我同意', FormApp.PageNavigationType.CONTINUE),
      consent.createChoice('I do not agree / 我不同意', FormApp.PageNavigationType.SUBMIT),
    ])
    .setRequired(true);

  form.addPageBreakItem().setTitle('About you / 关于你');
  form
    .addTextItem()
    .setTitle('Paper questionnaire number / 纸质问卷编号')
    .setHelpText('The number the group member gave you (1–97). / 组员告诉你的编号（1–97）。')
    .setValidation(FormApp.createTextValidation().setHelpText('A number from 1 to 97 / 请填 1–97 的数字').requireNumberBetween(1, 97).build())
    .setRequired(true);
  addBackground(form);

  try {
    form.setPublished(true);
  } catch (e) {
    Logger.log('Publish it manually from the editor if needed: ' + e);
  }
  Logger.log('EDIT  ' + form.getEditUrl());
  Logger.log('SHARE ' + form.getPublishedUrl());
}

/** One-off, idempotent: applies v2 to the form already shared (keeps its links and any responses). */
function patchLiveFormV2() {
  var form = FormApp.openById('12j7euPtJtWFZhcTzEjjbc1A_Ha3gT7_32zgF0LbKg6I');
  Logger.log('responses so far: ' + form.getResponses().length);
  function find(prefix) {
    var items = form.getItems();
    for (var i = 0; i < items.length; i++) if (items[i].getTitle().indexOf(prefix) === 0) return items[i];
    return null;
  }
  if (find('How often do you feel stressed')) {
    Logger.log('already patched, nothing changed');
    return;
  }
  var anchor = find('Have you used a mental-health');
  var old = find('What might stop you from using Haven?');
  if (!anchor || !old) throw new Error('form layout not recognised; nothing changed');

  var at = anchor.getIndex() + 1;
  addBackground(form).forEach(function (it, k) {
    form.moveItem(it.getIndex(), at + k);
  });
  var pos = old.getIndex();
  form.deleteItem(old);
  addBarriers(form).forEach(function (it, k) {
    form.moveItem(it.getIndex(), pos + k);
  });
  Logger.log('patched: ' + form.getItems().length + ' items');
}

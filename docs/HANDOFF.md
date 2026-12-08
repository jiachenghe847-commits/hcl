# 交接文档 · Handoff（2026-12-08）

写给接手的人或新的 Claude 会话。先读 [AGENTS.md](../AGENTS.md)（项目地图和规则），再读这份。这里记录到 2026-12-08 为止的状态、做过的决定和原因，以及还没做完的事。仓库和这份文档冲突时，以仓库里更具体的文档为准（链接见各节）。

---

## 1. 一句话现状

- **原型**已经上线并可用：https://haven-agent.haven-worker.workers.dev
- **课程作业**12/14 17:00 截止：Report 20%，Assignment 小组 15% + 个人 5%。由组长在 Moodle 提交。
- **测试数据：**只用第一轮，即 97 份纸质问卷，已录入旧 Google 表单。小组决定**不做第二轮**，也**没有课上测试**。
- **正在进行：**第一轮受访者本人填写“补充问卷”，补上老师要求的受访者背景。由负责的组员去联系。补充问卷目前 0 份回答。
- **报告正文由学生自己写。**Claude 只提供大纲、核对数字。

---

## 2. 红线（任何人接手都必须遵守）

| 规则 | 原因 |
|---|---|
| **不写报告正文和个人部分**，包括改写和润色成可以直接提交的句子。只给大纲、要点、要回答的问题，以及核对数字 | 两份课程说明的 C.2 条禁止提交 AI 生成的材料，包括改写。用户 2026-12-07 明确说“报告你可以给详细大纲，我自己写” |
| **不伪造、不补填任何数据。**第一轮缺的题只能由受访者**本人**补答；联系不上的就空着 | 伪造研究数据属于学术不端。用户曾要求“按现实可能创造参与者”，已拒绝 |
| 组员不能替任何受访者填补充问卷 | 同上 |
| 受访者姓名、组员邮箱**不进仓库、不进报告** | 隐私；姓名和编号的对照只留在负责组员本地 |
| git 提交和 PR **不加 AI 署名**（不加 Co-Authored-By 或 “Generated with”） | 用户的固定要求 |
| 不打印 `.dev.vars` 等密钥 | 安全 |
| Google 登录、OAuth 授权由用户本人操作；在 Chrome 里替用户分享、发送之前先确认 | 账号属于用户 |
| 改数据库结构、接口、登录、部署之前先问组长，并记进 `docs/DECISIONS.md` | AGENTS.md 规则 |

---

## 3. 测试数据：来龙去脉和决定

| 日期 | 发生了什么 | 决定 |
|---|---|---|
| 12/3 凌晨 | 旧问卷 “Feedback Haven HCI” 在 208 秒内收到 97 条回答，每条间隔 1–3 秒 | — |
| 12/7 | 审查导出文件（`Feedback Haven HCI .csv`），判断不是真人实时填写，记为无效；同时新建了 v2 问卷 | 当时决定不用 |
| 12/7 | 老师反馈：旧问卷第一道简答题（不想用的原因）的结果缺少受访者背景 | v2 问卷加了 3 道背景题，原因题改成多选 |
| 12/8 | 组员说明：97 份是先填纸质问卷、再批量录入的，纸质原件都在，而且是**实名**的 | 作为**第一轮**数据使用，条件见 [SUS-FORM.md](SUS-FORM.md) §0 |
| 12/8 | 没有课上测试 | 小组决定**不做第二轮**；v2 问卷不发出，保留备用 |
| 12/8 | 纸质问卷是实名的，可以回头找本人 | 新建**第一轮补充问卷**，由本人补答 3 道背景题，按纸质问卷编号对应 |

**还没得到答复、报告方法部分需要的信息**（问做第一轮的组员）：
1. 当时在哪里、什么时候、找了哪些人填的；
2. 这些人填之前**有没有实际用过 Haven 原型**，用的是哪个版本，做了哪些操作；
3. 是怎么批量录入的：手动录入还是用脚本。

**数据里要在报告中说明的地方**（已写进 SUS-FORM §0 和报告大纲）：
- 开放题里有和 Haven 对不上的回答：“有点贵”“贵”一共 13 条，“Hard to install” 2 条，但 Haven 免费，也不用安装；还有一些玩笑式回答，比如“钝角”“67”。
- SUS 分数分布很窄，标准差只有 7.0。
- 没有任务完成数据；背景是事后补的；第一轮测的是当时的原型版本，之后加的功能（比如 Agent 预约、停止共享）如果当时没有，就算**没有经过用户测试**。
- 要不要剔除某些回答由小组决定，规则要写进报告。

**第一轮数字**（97 份，不含补充问卷；`analyze.mjs` 算出，仅供核对）：
- SUS 均分 68.7，SD 7.0，中位数 67.5，范围 40–85，95% CI 67.2–70.1，等级 C，46 人（47%）≥ 68；
- 最费脑的功能：信息共享控制 32%，预约 20%；
- “咨询师看不见什么”：91/97 选了 “withhold”（旧问卷这题是单选）。

完整表格在课程文件夹的 `第一轮SUS数字 round1-summary.md`。

---

## 4. 问卷和链接

| 问卷 | 状态 | 链接 |
|---|---|---|
| 旧问卷 “Feedback Haven HCI”（第一轮） | 97 条回答，由做第一轮的组员管理。**应关闭“接受回复”**，还没确认是否已关 | 组员手里；导出文件 `Feedback Haven HCI .csv`（用户在微信收到的 zip） |
| v2 问卷 “Haven usability test”（原计划第二轮） | **不发出**，0 条回答，保留备用 | 填写 https://docs.google.com/forms/d/e/1FAIpQLSdDvcYyJuIKXMA9tFVai7jcZRSYEkVaDko1yUrRxMRuDv0jXA/viewform · 编辑 https://docs.google.com/forms/d/12j7euPtJtWFZhcTzEjjbc1A_Ha3gT7_32zgF0LbKg6I/edit |
| **第一轮补充问卷**（正在用） | 0 条回答（12/8）。负责的组员已加为**编辑者**，Google 提示编辑者可以删除回复 | 填写 https://docs.google.com/forms/d/e/1FAIpQLSfSl34DO1E7RIff77tpd9phGV8tqMkUQWzMqGS_sp7l-BQqWw/viewform · 编辑 https://docs.google.com/forms/d/1yRDdsZp2_4-TsBtAqzWfIRqxSmpMPslyeldbV2u78ZY/edit |

- v2 问卷和补充问卷都属于用户本人的 Google 账号，由 [sus-form/build-form.gs](sus-form/build-form.gs) 生成：`buildHavenForm`、`buildRound1Supplement`，以及打补丁用的 `patchLiveFormV2`。
- Apps Script 项目：https://script.google.com/home/projects/1mR-uTWxK9OcwOHH3E3sRPi61akMNqB2prCqEOEYldQkNIoBr08AWnocu/edit ，代码和 `build-form.gs` 保持一致。
- **改问卷的规则：**先改 `build-form.gs`。问卷已经发出去的，写一个补丁函数直接改线上问卷，不要重新生成，这样链接不变。不要只在表单界面里手改。
- 补充问卷的结构：知情同意（同时同意把纸质答案用于报告，不同意的直接提交）→ 纸质问卷编号（只接受 1–97）→ 和 v2 完全相同的 3 道背景题（压力频率、是否知道怎么预约学校咨询、找咨询师的可能性 1–5）。不问姓名。
- 招募消息 [sus-form/recruit.md](sus-form/recruit.md) 和海报 `sus-form/poster.png` 是给 v2 问卷用的，现在**不用**。

### 补充问卷的执行步骤（负责的组员）

1. 纸质问卷按当初录入的顺序编号 1–97。**编号就是导出数据的行号。**
2. 用课程文件夹的 `第一轮编号对照表 round1-matching.csv` 核对：每张纸的 SUS 10 题答案要和同号那一行一致，最后一列标“一致”。对不上的先别配。
3. 私聊每位受访者，发链接和**他本人的编号**，由本人填写。
4. 有人选“不同意”时，表单记不到他的编号，所以要私下问清楚是哪一张；那一张纸质答案也不能再用。
5. 姓名和编号的对照只留在组员本地。
6. 目标是 12/11 前补完，然后在表单“回复”里导出 CSV，交给用户。

---

## 5. 分析脚本

位置：`docs/sus-form/`。只用 Node，因为这台电脑没有 Python。

```
node docs/sus-form/analyze.mjs <第一轮导出.csv> [<补充问卷导出.csv>]
node docs/sus-form/analyze.mjs <v2 问卷导出.csv>
node --test "docs/sus-form/*.test.mjs"
```

- 脚本根据列自动识别是旧问卷（`round1.mjs`）还是 v2 问卷（`analyze.mjs`）。两种都不是的文件，比如模拟数据，会直接报错。
- 输出 `<文件名>.summary.md`（表格）和 `<文件名>.scores.csv`（每人一行），写在 CSV 旁边。
- 第一轮加上补充问卷之后，还会输出：补了背景的人数、拒绝人数、编号问题（重复编号以后提交的为准、超出范围的编号）、按背景分组的 SUS 均分，以及“不愿用的原因（原文）× 背景”交叉表。原因是开放题，**归类由学生自己做**，归类规则写进方法部分。
- 可疑回答只**标出来**，不自动剔除。
- 测试：19 个，全部通过。数据都在内存里临时构造，没有写出任何假数据文件。
- Windows 上 `node --test docs/sus-form/` 跑不起来，要用上面带引号的通配写法。
- 第一轮导出的一份副本放在会话临时目录（scratchpad）里，可能已被清理。原件以用户微信里的 zip 为准。

**拿到补充问卷导出以后，Claude 要做的：**运行上面的命令，把数字表交给用户，并且只给数字。然后提醒用户：补了背景的人数、拒绝的人数和编号问题，都要写进报告的方法部分。

---

## 6. 原型和代码

- 线上：https://haven-agent.haven-worker.workers.dev ，部署命令是在仓库根目录运行 `npm run deploy`。最近一次部署是 2026-12-07（版本 0a0e9bdf），内容是 App 里的 5 个新测试任务和在线咨询的提示文案。
- `npm test` 有 129 个测试，CI 会跑；另外还有分析脚本的 19 个测试。
- 仓库：https://github.com/jiachenghe847-commits/hcl ，直接提交到 `main`。
- **还没做的：**
  - **T1**：组长设置 `DEMO_COUNSELLOR_PASSCODE`，否则咨询师视角一直锁着；
  - **B9**：Agent 预约改期后，共享的条目会丢失。隐私上是安全的，但需要组长决定要不要改接口；在那之前，演示时不要展示“Agent 预约后再改期”；
  - 其余缺口见 [TASKS.md](TASKS.md) §B。
- App 里的 5 个测试任务（`i18n.ts` 的 `task1`–`task5`）是为第二轮准备的。现在没人用这些任务做测试，**报告里不能把它们写成测过的任务。**

---

## 7. 报告

- 大纲：[REPORT-OUTLINE.md](REPORT-OUTLINE.md)，12/8 已按“只有第一轮”改过：
  - 4.4 写第一轮参与者实际做过的操作；
  - 5.2 没有任务完成率，改用旧问卷第 6 题（哪些功能能轻松完成）的自评勾选率；
  - 5.5b 是老师特别要求的“原因 × 背景”；
  - 5.6 补充局限性。
- 换图对照：[REPORT-UPDATES.md](REPORT-UPDATES.md)。截图在 `docs/screenshots/`，课程文件夹里有一份 `screens-v2/`。
- Report §2 还缺的部分：咨询师 persona、情境、两套设计方案（A 聊天式 Agent，B 嵌入流程的卡片式 Agent）。这些都由学生自己写、自己画。
- 提交物：两份 PDF，`programme_groupID_report.pdf` 和 `programme_groupID_assignment.pdf`，另有每人一份个人 Next iteration。交给组长，12/14 17:00 前提交。
- 比赛：12/16 提交材料，12/20 决赛，见 TASKS.md 关键日期和 T8。

---

## 8. 待办（按负责人）

**做第一轮的组员**
- [ ] 回答 §3 的三个问题；
- [ ] 纸质原件拍照备份，原件保留到成绩公布；
- [ ] 关闭旧问卷的“接受回复”；
- [ ] 按 §4 的步骤发补充问卷，12/11 前补完，然后导出 CSV。

**用户（负责整合报告的组员）**
- [ ] 拿到补充问卷导出后交给 Claude 跑数字，或者自己运行 §5 的命令；
- [ ] 按大纲写报告，在 `SUS_Analysis_Template.xlsx` 里自己算一遍，和脚本结果对照；
- [ ] 收集每人的贡献内容、学号和照片；每人自己写个人部分；
- [ ] 拼成两份 PDF 交给组长。

**组长**
- [ ] T1 演示口令（如果演示时要用咨询师视角）；
- [ ] 决定 B9 要不要修；
- [ ] Moodle 提交；T10 API 报销材料（12/29 前）。

**Claude（下一次会话）**
- [ ] 用户发来补充问卷导出后：运行分析，只给数字表；
- [ ] 如果之后又改了问卷：先改 `build-form.gs`，写补丁函数，同步 Apps Script，再更新这份文档和 SUS-FORM.md。

---

## 9. 课程文件夹里的文件

路径：`03_课堂作业/human interaction/human interaction/`（不在仓库里）。

| 文件 | 内容 |
|---|---|
| `报告大纲 REPORT-OUTLINE (2026-12-08).md` | 大纲副本，和仓库同步 |
| `第一轮SUS数字 round1-summary.md` / `第一轮每人分数 round1-scores.csv` | 第一轮分析结果，不含背景 |
| `第一轮编号对照表 round1-matching.csv` | 给负责组员核对纸质问卷用；姓名那一列只在本地填 |
| `SUS测试海报 poster.png` / `SUS招募消息 recruit.md` | v2 问卷用的，现在不用 |
| `screens-v2/` | 新截图 |
| `Background_Research_Tasks1-7.docx` 等 | 已有的课程材料 |

`haven-survey-sim/` 是别的组员做的**模拟数据**（23 行）。列和问卷对不上，SUS 等级阈值也是错的，**不能用在报告里**。

---

## 10. 环境备注（给 Claude）

- Windows。Bash 工具是 Git Bash，没有 Python，用 Node 写脚本。
- 操作 Google 表单和 Apps Script 要用 **Claude in Chrome**（用户已经登录），内置浏览器没有登录 Google。在 Apps Script 编辑器里改代码：用 `monaco.editor.getModels()[0].setValue()` 写入，Ctrl+S 保存，在函数下拉框里选中函数，再点“运行”，然后从执行日志里读链接。
- 截图和海报用 playwright-core 加 Edge（`channel: 'msedge'`）生成。

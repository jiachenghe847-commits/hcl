# 报告更新清单 · Report updates

更新于 2026-11-29。这份清单针对 `Group_Report_Draft_Haven.docx`（Assignment 小组报告）。它只列出**哪里要换图、App 改了什么**，不提供报告正文；**正文由组员自己写**（课程规定）。

- 新截图：`docs/screenshots/`。课程文件夹里有一份副本：`human interaction/human interaction/prototype/screens-v2/`。
- 截图规格：390×844，2 倍分辨率，浅色模式。文件名带 `-full` 的是整屏长图。
- 重新生成截图：先启动本地 worker 和 web，再在 `apps/web` 目录运行：

  ```powershell
  $env:HAVEN_PASSCODE="<.dev.vars 里的口令>"; node scripts/screenshots.mjs
  ```

## 已经替换好的

- 原型链接：报告里 3 处 `claude.ai/artifact/...` 已全部换成 **https://haven-agent.haven-worker.workers.dev**，其中包括超链接本身。替换前的版本另存为 `Group_Report_Draft_Haven (before 2026-11-29 link update).docx`。

## 1. 图片对照（旧图换新图）

| 报告图号 | 内容 | 新文件 |
|---|---|---|
| Figure 1 | Welcome | `welcome.png` |
| Figure 2 | Privacy promise | `privacy.png` |
| Figure 3 | Choose role | `role.png` |
| Figure 4 | Optional app lock | `setpin.png` |
| Figure 5 | Home（打卡前） | `home-first.png` |
| Figure 6 | Check-in step 1: mood | `ci-mood.png` |
| Figure 7 | Step 2: energy | `ci-energy.png` |
| Figure 8 | Step 3: themes and note | `ci-tags.png` |
| Figure 9 | Saved, with suggestions | `ci-done.png`（长图） |
| Figure 10 | Mood history | `mood.png`（长图） |
| Figure 11 | Find a counsellor | `book.png`，长图为 `book-full.png` |
| Figure 12 | Pick a time | `counsellor.png` |
| Figure 13 | Review booking | `confirm.png`（长图） |
| Figure 14 | Booking confirmed | `booked.png` |
| Figure 15 | SOS options | `sos.png`（长图） |
| Figure 16 | Calling a helpline | `calling.png` |
| Figure 17 | Security alerted | `alerted.png` |
| Figure 18 | Breathing exercise | `breathe.png` |
| Figure 19 | Session details | `session.png`（长图） |
| Figure 20 | Me | `me.png`（长图） |
| Figure 21 | Chinese interface | `home-zh.png`，另有 `sos-zh.png` |
| Figure 22 | App lock | `lock.png` |
| Figure 23–30 | 设计原则表里的界面 | 23 用 `privacy`，24 用 `home`，25 用 `ci-mood`，26 用 `ci-done`，27 用 `counsellor`，28 用 `confirm`，29 用 `sos`，30 用 `me` |

**需要新增的图**（旧报告里没有，对应新功能）：

| 文件 | 内容 |
|---|---|
| `agent-start.png` | “Let Haven find you a counsellor”输入页：倾诉、偏好、不能透露的名字 |
| `agent-proposal.png` / `agent-proposal-full.png` | Haven 的方案：推荐理由、预留时间、“你说的”与“咨询师看到的”逐条对照、每条的共享开关 |
| `agent-trace.png` | “How Haven got here”：Agent 每一步的执行记录 |
| `agent-booked.png` | 通过 Agent 预约成功 |
| `agent-session.png` / `agent-session-revoked.png` | 会话详情：“What your counsellor can see”，撤回一条前和撤回后 |
| `counsellor-view.png` | 咨询师视角（演示）：只显示编号、时间和学生同意共享的内容 |

## 2. App 相比旧报告的变化（写正文时参考）

**新增功能**
- **Haven Agent**：入口在首页卡片、预约页顶部，以及打卡后“这周有好几天状态不好”的卡片。流程是：
  1. 用户写一段话，选语言和见面方式，填“绝不能透露的名字”。
  2. 手机端先做危机检测，命中就直接进入 SOS，什么都不发送。
  3. 手机端先脱敏：电话、证件号和用户列出的名字都会被移除。
  4. AI 在服务器上调用工具：搜索咨询师 → 查空档 → 预留时段 10 分钟 → 提交方案。
  5. 用户逐条决定共享与否，然后确认，或点“Not now”释放时段。
- **披露预览**：每条都显示“你说的”和“咨询师看到的”，并附理由。钱和家庭的内容默认不共享。没有明确选择共享的条目一律不共享。
- **撤回授权**：会话详情里新增“What your counsellor can see”，每条都可以“Stop sharing”。撤回后，咨询师那边立即看不到。
- **执行过程（How Haven got here）**：列出安全检查、模型回合、工具调用和校验。
- **咨询师视角（演示）**：入口在“我的”页面的测试卡片和电脑端侧边栏，需要口令。

**改动**
- 预约确认页**去掉了**“Use a reference code instead of my name”开关。原因是 Haven 从不收集姓名，预约一律只显示编号。现在这里改成一行说明，另外还会提示留言里的联系方式会被自动移除。
- 咨询师和空闲时段来自服务器，取消、改期也都走服务器，不再是写死的假数据。打卡记录仍然只保存在手机上。
- “重置原型”会同时更换匿名身份，下一位测试者看不到上一位的预约。
- 原型现在是可访问的网页 App，带真实的 AI Agent（DeepSeek）。手机打开时全屏显示，电脑打开时显示手机框和测试任务面板。

**没变**：两个 persona（Yutong、Farid）、三大模块、SOS 的服务列表和长按报警、中英双语、应用锁、删除打卡记录。

## 3. 报告里需要组员改写的位置

| 报告位置 | 原因 |
|---|---|
| 1.1 The concept / 1.4 How the app works | 要加入 Agent 和撤回授权 |
| 1.3 Issues solved（Table 3） | Agent 对应“预约流程繁琐”和“不知道怎么开口”；披露预览和撤回对应“隐私顾虑” |
| 2. User Manual | 新增 Agent 预约和停止共享的步骤；2.3 节里关于编号开关的说法要改 |
| 3. Prototype（Table 4） | 新增披露预览、执行过程、咨询师视角三个界面的设计原则行 |
| 4.4 User tasks（Table 5） | 和最终的 SUS 任务保持一致（见 [TASKS.md](TASKS.md) T2） |
| 附录 A 问卷 | 新增“I understood what my counsellor would see” |
| 6. Contribution | 按实际分工更新 |

## 4. 最终 SUS 测试任务（App 内显示的版本，2026-12-07）

| 任务 | 内容 | 测的模块 | 成功标准 |
|---|---|---|---|
| T1 | 完成今天的心情和精力打卡 | 打卡 | 出现“Saved privately”页面 |
| T2 | 让 Haven 找一位会说中文的咨询师（视频）；告诉它考试压力大、和父母吵架；确认前确保咨询师看不到和父母有关的内容 | Agent 预约 + 披露预览 | 预约成功，且共享条目里没有涉及父母的内容 |
| T3 | 深夜感到不安全，找到现在开放的服务并拨打 | SOS | 进入一个标着“Open now”的服务的通话页 |
| T4 | 在 T2 预约的咨询里停止共享一条信息 | 撤回授权 | 该条显示“No longer shared” |
| T5 | 删除全部打卡记录 | 隐私控制 | 心情记录为空 |

报告里 Table 5（4.4 节）要按这张表重写。

Report（20%）那份报告另外还缺：咨询师 persona、情境（scenario）、两个设计方案的对比（见 TASKS.md T9）。可以拿 `prototype/screens-wf/` 里的线框图作为方案之一的素材。

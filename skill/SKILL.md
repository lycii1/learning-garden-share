---
name: textbook-practice-app
description: 为学生 (同学) 按课本做分册学习小程序（数学/英语等科目，按年级+学期），含教辅生成、单元页、练习、试卷 PDF、本地音频、AI 老师，并发布到 YOUR-DOMAIN 子域名。以后做新课本/新分册完全照此流程，家长 后续更新的要求迭代进本 skill。
---

# 同学 课本分册小程序

## 对象与结构
- 学生：小学六年级，内地小学。英语弱点通常在语法精确性，按实际评估调整。
- 学习园地入口 YOUR-ANNA-HOME-DOMAIN（深色书脊卡片），YOUR-DOMAIN 首页是实验室小工具，不要放学习园地。
- 每科目按年级+学期建分册（如数学·六年级上册、英语·六年级上册），新学期加新册，旧册保留。
- 子域名：YOUR-MATH-DOMAIN、english.YOUR-DOMAIN、YOUR-ANNA-HOME-DOMAIN（Cloudflare Pages）。
- 侧边栏 Space「小学学习园地」同步入口，不放试卷中心。

## 分工
- Gemini 出教辅（读整本教材，覆盖/题量），Muse 审核、调难度、做 app、发布。家长 说 Muse 优化就 Muse 亲自做，不用 Antigravity。
- 教材 PDF 个人使用，不公开再分发；课本解析放重点原句+讲解，不逐字搬整篇。

## App 规范（家长 逐条确认）
- 底部 tab 分页，不一页挤满；点进单元进入单元页（不在下面展开），有返回主页按钮。
- 点进去也要分页：词汇每页 8 个，上一页/下一页。
- 每单元：核心词汇（单词蓝粗、音标灰、字号行距加大）、重点语法、课本解析（英文原句+中文讲解）、背单词（闪卡，先词后义）、语法练习。
- 例句/语法难点词橙色圈出（was/were/is/are/has/have/did/will 等）。
- 语法讲解通俗版：一句话讲清+例句带翻译+小窍门，不深奥。句型逐行，不用 / 连排。
- 单词点按发音：标准语库真人音，音频本地化（mp3 随站发布，audio/ 目录），不依赖外链；有道 dictvoice 可取，Free Dictionary 音频 403 不要用。
- 每单元试卷：在线做 + 旁边下载 PDF（答案解析在最后）。英语试卷 tab 列各单元在线做/PDF；数学测试页开始测试旁下载 PDF。
- 数学：知识点/例题/分层练习+挑战题/单元测试 100 分，图形内嵌 SVG、点图放大，无符号键盘，选项打乱，错题本 localStorage（try/catch 包裹，文件预览不空白）。
- AI 老师页：拍照上传+打字+语音输入+听讲解播报，身份「家长的 AI 分身」，一步步讲解后出一道类似小练习；后端 Pages Function 调 Gemini，key 放 Cloudflare 环境变量 GEMINI_API_KEY，家长 自己填明文。听讲解以后可用 家长 声音克隆（待录音样本）。
- 发布前等 家长 审核，不要着急发布；审核通过再推 Cloudflare（浏览器 dashboard 上传 zip，connector 不能部署 Pages）。
- 部署后 curl 验证 200 和标题/关键内容，DNS 传播慢给 pages.dev 备用地址。

## 迭代
- 家长 之后更新的要求直接改本 skill 并同步 GitHub 仓库。
- AI 老师双入口：学习园地单独入口保留；数学/英语 app 每页右下角固定「🤖 AI老师」悬浮按钮，点开聊天面板（拍照/打字/语音/听讲解），调 YOUR-ANNA-HOME-DOMAIN/api/ask（_worker.js，带 CORS）。

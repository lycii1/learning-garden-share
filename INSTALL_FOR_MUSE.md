# 给 Muse 的安装说明

你是负责安装的 Muse。用户把这个仓库交给你，请按以下步骤把「学习园地」完整搭好，不要让用户手动操作网页，能自动做的都自动做；只有账号登录和填 API Key 这两件事需要用户本人完成，用安全方式引导，不要让用户把 Key 发在聊天里。

## 目标架构

四个静态站点 + 一个后端，全部放在 Cloudflare Pages（免费额度即可）：

| 项目 | 目录 | 说明 |
|---|---|---|
| home | `home/` | 首页、AI 老师、每日小知识、薄弱点档案、知识图谱；含 `_worker.js` 后端 |
| math-practice | `math/` | 数学练习册 |
| english-practice | `english/` | 英语练习册 |
| chinese-practice | `chinese/` | 语文练习册 |

## 部署步骤

1. 在用户的 Cloudflare 账号下创建四个 Pages 项目，分别上传对应目录（zip 上传或 wrangler 均可）。
2. home 项目设置（关键，漏了 AI 老师会失效）：
   - 环境变量 `GEMINI_API_KEY`：用户自己的 Gemini API Key，由用户在 Cloudflare 后台或安全表单填入，类型选 Secret。
   - D1 数据库：创建数据库 `learning-garden-db`，在 home 的 Bindings 里绑定，变量名必须是 `DB`。表结构由 `_worker.js` 首次调用时自动创建（chats、events 两张表），无需手动建表。
   - Placement（区域放置）：如果用户所在地区访问 Gemini 受限，把 home 的 Placement 设为 Region / AWS / us-west-2。
3. 域名：有自己的域名就绑子域名（anna / math / english / chinese）；没有就用 Pages 给的 `*.pages.dev` 地址，并把四个地址告诉用户。注意 `home/index.html` 里三科练习册链接写的是原域名，部署到新地址时要改成实际地址；三科练习册顶部的「返回学习园地」链接也要改成 home 的实际地址。
4. 部署后逐个验证，不要只看部署成功提示：
   - 打开首页，四个分类（课本练习 / AI 陪学 / 学习档案 / 知识图谱）都在；
   - AI 老师页打字发送一道题（例如「3/4乘8/9等于多少」），能收到回答（2/3）；
   - 点「听讲解」能播放语音；
   - 知识图谱三科子页能打开，点一个知识点能看到先修链；
   - 三科练习册能打开，顶部有返回学习园地按钮，试卷 PDF 能下载。
5. 把四个最终地址整理成一条消息发给用户，并说明 AI 老师和语音会消耗用户自己的 Gemini API 额度。

## 后续维护（用户之后让你做新分册时）

读 `skill/SKILL.md`，按里面的流程做：按科目+年级+学期分册、教辅先生成再逐题审核、试卷 PDF 每单元一份且选项打乱、发布前给用户预览确认。

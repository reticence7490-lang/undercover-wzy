# 谁是卧底 · Undercover

一个纯前端的「谁是卧底」：**6 名玩家、2 个卧底、每人一个词**，你当主持人+观众，
看 6 个 AI 玩家靠一句话试探彼此、互相投票，把卧底揪出来。

没有后端、没有数据库、不需要登录。**不填任何 Key 也能完整玩一局**——本地有两套现成的
发言与投票引擎；想让它更聪明，就接自己的 Dify 工作流。

![设置页](docs/setup-words.png)

![投票页](docs/voting.png)

---

## 玩法

1. **设置页**：填平民词/卧底词，或点「🎲 随机选词」从 21 组词库里抽一对
2. **身份页**：6 名玩家的身份与词一次性摊开（2 人拿到卧底词，看谁在装）
3. **发言与投票**：AI 玩家依次描述自己的词，然后各自投票
4. **淘汰**：票最多的人出局；**平票则本轮无人出局**
5. **胜负**：卧底全部出局 → 平民胜；存活平民数 ≤ 卧底数 → 卧底胜
6. 一轮轮重复，直到分出胜负，结算页会把所有人的真实身份亮出来

> 词越像越好玩。词库里都是这种对：`咖啡 / 奶茶`、`口罩 / 围巾`、`钢琴 / 电子琴`。

---

## 两种 AI 模式

| 模式 | 怎么来 | 特点 |
| --- | --- | --- |
| **本地 AI 模式**（默认） | `src/ai/localEngine.js`，浏览器里直接算 | 零配置、零成本、离线可玩；发言是模板拼的，**不会真的理解词义** |
| **Dify AI 模式** | 你在 Dify 里搭一个工作流，填两个环境变量 | 发言更像人、会顺着上下文互相拆台；需要自己的 Key |

页面顶部会显示当前模式：`本地 AI 模式（未配置 Dify）` / `Dify AI 模式`。

### 接 Dify

1. 在 Dify 建一个**工作流**应用，入参按 `src/App.vue` 里 `requestDifyResult()` 传的字段：
   `normal_word`、`spy_word`、`spy_id`、`spy_ids`、`round`、`alive_players`、`speech_history`、`vote_history`
2. 工作流的**输出必须是 JSON 字符串**（`answer`），结构：
   ```json
   {
     "round": 1,
     "speeches": [{ "playerId": 1, "text": "话" }],
     "votes": [{ "voterId": 1, "targetId": 4 }]
   }
   ```
3. 复制 `.env.example` 为 `.env`，填：
   ```ini
   VUE_APP_DIFY_API_URL=http://localhost:8080/v1/chat-messages
   VUE_APP_DIFY_API_KEY=app-你的key
   ```
4. `npm run serve` 重新起一次（环境变量是编译期注入的）

`.env` 已在 `.gitignore` 里，不会被提交。

---

## 本地跑起来

```bash
npm install
npm run serve       # http://localhost:8080
npm run build       # 产物在 dist/
npm test            # 本地引擎单测（5 个用例）
```

部署到 GitHub Pages：仓库已带 `.github/workflows/pages.yml`，推到 `main` 后在
**Settings → Pages → Source 选 GitHub Actions** 即可，构建时自动带 `/undercover-wzy/` 子路径。

---

## 目录结构

```
undercover/
├─ src/
│  ├─ App.vue            全部界面与游戏流程（设置/身份/发言/投票/结算）
│  ├─ config.js          从环境变量读 Dify 配置，判断当前模式
│  └─ ai/localEngine.js  本地发言 + 投票引擎（纯函数，可注入随机源）
├─ tests/local-engine.test.mjs  引擎单测：发言覆盖、投票合法性、平票、胜负判定
├─ docs/                 截图
└─ vue.config.js         publicPath 可用 PUBLIC_PATH 覆盖（Pages 子路径用）
```

---

## 已知限制

- 是「旁观式」的：人类不参与发言，只做主持与围观
- 本地引擎的发言是模板，同一个词听多了会眼熟；想要真对话质量请接 Dify
- 固定 6 人 / 2 卧底是写死的（`App.vue` 的 `spyCount`），改人数要动 `App.vue` 里的初始化和 `localEngine` 的阈值

---

## 许可

[MIT](LICENSE)

/**
 * 本地 AI 引擎：没有配置 Dify 时，由它在浏览器里模拟另外几位玩家的发言和投票。
 *
 * 产出结构和 Dify 工作流返回的 JSON 完全一致，所以 App.vue 里的处理逻辑不用改：
 *   { round, speeches:[{playerId,text}], votes:[{voterId,targetId}],
 *     isTie, eliminatedPlayer, gameOver, winner, nextSpeechHistory, voteSummary }
 *
 * 纯函数 + 可注入随机源，方便测试。
 */

/** 平民的发言：描述得比较具体，暗合自己的词 */
const CIVILIAN_LINES = [
  '这东西我身边挺常见的，基本天天都能碰上。',
  '我第一感觉是实用，就是有点小贵。',
  '说不上多喜欢，但生活里确实离不开。',
  '得看场合吧，不是什么时候都合适。',
  '这个我熟，细节挺多的，一时半会儿说不完。',
  '挺大众的一个选择，周围用的人不少。',
  '我平时用得不算多，但每次用都挺顺手。',
  '给它打个分的话，七分吧，扣分在价格上。'
]

/** 卧底的发言：更空泛、更爱打太极，偶尔露出一点违和感 */
const SPY_LINES = [
  '我大概知道是什么，就是平时见得不多。',
  '感觉挺有意思的，好不好用得看人。',
  '我理解的和大家应该差不多，先听你们说。',
  '这个我接触得少，不过我猜跟日常有关系。',
  '嗯……我觉得还挺常见的，说不上特别。',
  '我用过几次，感觉一般般吧，没太大感觉。',
  '你们说的我都能对上，暂时没什么补充。',
  '反正大方向我同意，细节上可能有点出入。'
]

function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length]
}

function shuffle(rng, list) {
  const arr = list.slice()
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * @param {object} input
 * @param {Array<{id:number,name:string,role:'spy'|'civilian',eliminated:boolean}>} input.players
 * @param {number} input.round
 * @param {string} input.speechHistory 之前各轮发言的纯文本
 * @param {Function} [rng] 随机源，默认 Math.random
 */
export function generateRound(input, rng = Math.random) {
  const players = input.players || []
  const round = input.round || 1
  const alive = players.filter((p) => !p.eliminated)

  if (alive.length < 2) {
    return {
      round,
      speeches: [],
      votes: [],
      isTie: false,
      eliminatedPlayer: null,
      gameOver: true,
      winner: alive.length && alive[0].role === 'spy' ? 'spy' : 'civilian',
      nextSpeechHistory: input.speechHistory || '',
      voteSummary: ''
    }
  }

  // 1. 发言
  const speeches = shuffle(rng, alive).map((p) => ({
    playerId: p.id,
    text: pick(rng, p.role === 'spy' ? SPY_LINES : CIVILIAN_LINES)
  }))

  // 2. 投票：平民有一定概率投中卧底，卧底主要投平民
  const votes = alive.map((voter) => {
    const others = alive.filter((p) => p.id !== voter.id)
    const spies = others.filter((p) => p.role === 'spy')
    const civilians = others.filter((p) => p.role === 'civilian')
    let pool = others

    if (voter.role === 'spy') {
      pool = civilians.length ? civilians : others
    } else if (spies.length && rng() < 0.45) {
      pool = spies
    }
    const target = pick(rng, pool)
    return { voterId: voter.id, targetId: target.id }
  })

  // 3. 计票
  const tally = new Map()
  votes.forEach((v) => {
    tally.set(v.targetId, (tally.get(v.targetId) || 0) + 1)
  })
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1])
  const maxVotes = ranked.length ? ranked[0][1] : 0
  const top = maxVotes > 0 ? ranked.filter(([, n]) => n === maxVotes) : []
  const isTie = top.length !== 1
  const eliminatedPlayer = isTie ? null : top[0][0]

  const nameOf = (id) => (players.find((p) => p.id === id) || {}).name || `成员${id}`
  const voteSummary = isTie
    ? `第${round}轮投票：${top.length ? top.map(([id, n]) => `${nameOf(id)}(${n}票)`).join('、') : '全员弃权'}，平票，本轮无人出局。`
    : `第${round}轮投票：${top.map(([id, n]) => `${nameOf(id)}(${n}票)`).join('、')}，${nameOf(eliminatedPlayer)} 被淘汰。`

  // 4. 判胜负（把本轮淘汰结果算进去）
  //    规则与 App.vue 的 checkGameResult 保持一致：
  //    卧底全出局 → 平民胜；存活人数 <= 卧底数 × 2 → 卧底胜
  const outIds = new Set(eliminatedPlayer ? [eliminatedPlayer] : [])
  const rest = alive.filter((p) => !outIds.has(p.id))
  const spiesLeft = rest.filter((p) => p.role === 'spy').length
  const gameOver = spiesLeft === 0 || rest.length <= spiesLeft * 2
  let winner
  if (gameOver) winner = spiesLeft === 0 ? 'civilian' : 'spy'

  // 5. 累计文本历史，喂给下一轮
  const speechText = speeches.map((s) => `${nameOf(s.playerId)}：${s.text}`).join('\n')
  const nextSpeechHistory = [input.speechHistory, speechText].filter(Boolean).join('\n')

  return {
    round,
    speeches,
    votes,
    isTie,
    eliminatedPlayer,
    gameOver,
    winner,
    nextSpeechHistory,
    voteSummary
  }
}

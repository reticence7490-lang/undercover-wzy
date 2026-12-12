<template>
  <div class="game-container">
    <div class="page" v-if="gamePhase === 'setup'">
      <div class="header">
        <div class="emoji">🎮</div>
        <h1 class="title">游戏设置</h1>
        <p class="subtitle">配置游戏词语（固定 6 人，随机 2 名卧底）</p>
        <p class="ai-mode-tag">{{ AI_MODE_LABEL }}</p>
        <div class="progress">
          <div class="progress-item active"></div>
          <div class="progress-item"></div>
          <div class="progress-item"></div>
          <div class="progress-item"></div>
        </div>
      </div>

      <div class="setup-content">
        <div class="section">
          <div class="section-header" @click="toggleWords">
            <h3 class="section-title">📝 词语设置</h3>
            <span class="toggle-icon">{{ showWords ? '▼' : '▲' }}</span>
          </div>
          <div class="words-panel" v-show="showWords">
            <div class="word-input">
              <label>平民词</label>
              <input v-model="civilianWord" type="text" placeholder="如：咖啡" />
            </div>
            <div class="word-input">
              <label>卧底词</label>
              <input v-model="spyWord" type="text" placeholder="如：奶茶" />
            </div>
            <button class="random-btn" @click="randomWords">
              🎲 随机选词
            </button>
            <div class="word-list">
              <p>可选词库：</p>
              <div class="word-pairs">
                <span v-for="(pair, idx) in wordLibrary" :key="idx" class="word-pair">
                  {{ pair.civilian }} / {{ pair.spy }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button 
        class="main-btn" 
        :class="{ disabled: !canStart }"
        @click="startGame"
      >
        🚀 开始游戏
      </button>
    </div>

    <div class="page" v-else-if="gamePhase === 'view-identity'">
      <div class="header">
        <div class="emoji">🕵️</div>
        <h1 class="title">身份分配</h1>
        <p class="subtitle">6 名玩家中随机 2 名为卧底，下方为身份与词语分配情况</p>
        <div class="progress">
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item"></div>
          <div class="progress-item"></div>
        </div>
      </div>

      <div class="words-reveal">
        <div class="word-card civilian">
          <span class="word-type">平民词</span>
          <span class="word-text">{{ civilianWord }}</span>
        </div>
        <div class="word-card spy">
          <span class="word-type">卧底词</span>
          <span class="word-text">{{ spyWord }}</span>
        </div>
      </div>

      <div class="cards-grid">
        <div 
          v-for="player in players" 
          :key="player.id"
          class="player-card"
          :class="{ spy: player.role === 'spy' }"
        >
          <div class="card-icon">{{ player.avatar }}</div>
          <div class="card-name">{{ player.name }}</div>
          <div class="card-word">
            <div class="word-label">{{ player.role === 'spy' ? '🕵️ 卧底词' : '👥 平民词' }}</div>
            <div class="word-value">{{ player.word }}</div>
          </div>
        </div>
      </div>

      <button 
        class="main-btn" 
        @click="startAiRound"
      >
        🤖 开始 AI 发言与投票
      </button>
    </div>

    <div class="page" v-else-if="gamePhase === 'speaking'">
      <div class="header">
        <div class="emoji">💬</div>
        <h1 class="title">发言阶段</h1>
        <p class="subtitle">按顺序描述你的词语，不要太明显哦</p>
        <div class="progress">
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item"></div>
        </div>
      </div>

      <div class="speaking-content">
        <div class="current-speaker">
          <div class="speaker-emoji">🎤</div>
          <div class="speaker-text">
            <p class="speaker-label">当前发言</p>
            <p class="speaker-name">{{ currentSpeaker?.name || '等待开始' }}</p>
          </div>
        </div>

        <div class="speaking-order">
          <p class="order-label">发言顺序</p>
          <div class="order-list">
            <div 
              v-for="player in alivePlayers" 
              :key="player.id"
              class="order-item"
              :class="{ 
                current: player.id === currentSpeaker?.id,
                finished: player.speaked 
              }"
            >
              {{ player.name }}
              <span v-if="player.speaked" class="check-icon">✓</span>
            </div>
          </div>
        </div>
      </div>

      <!-- AI 错误提示 -->
      <div v-if="aiError" class="ai-error">
        ⚠️ {{ aiError }}
        <button class="ai-retry-btn" @click="aiError = ''">关闭</button>
      </div>

      <!-- AI 发言展示 -->
      <div v-if="Object.keys(playerSpeeches).length > 0" class="ai-speeches">
        <p class="ai-speeches-title">🤖 AI 发言内容</p>
        <div 
          v-for="player in players.filter(p => playerSpeeches[p.id])" 
          :key="player.id"
          class="ai-speech-item"
        >
          <span class="ai-speech-name">{{ player.name }}</span>
          <span class="ai-speech-text">"{{ playerSpeeches[player.id] }}"</span>
        </div>
      </div>

      <!-- AI 加载状态 -->
      <div v-if="isAiRunning" class="ai-loading">
        <span class="ai-loading-spinner"></span>
        🤖 AI 玩家思考中...
      </div>

      <button 
        class="main-btn" 
        :class="{ disabled: isAiRunning }"
        :disabled="isAiRunning"
        @click="nextSpeaker"
      >
        <template v-if="isAiRunning">🤖 AI 玩家思考中...</template>
        <template v-else>{{ allSpeaked ? '🎯 结束发言，AI 自动投票' : '➡️ 下一位' }}</template>
      </button>
    </div>

    <div class="page" v-else-if="gamePhase === 'voting'">
      <div class="header">
        <div class="emoji">🎮</div>
        <h1 class="title">{{ aiRoundResult ? '第 ' + aiRoundResult.round + ' 轮' : '加载中...' }}</h1>
        <p class="subtitle">AI 发言与投票结果</p>
        <div class="progress">
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
        </div>
      </div>

      <!-- AI 加载状态 -->
      <div v-if="isAiRunning" class="ai-loading full">
        <span class="ai-loading-spinner"></span>
        🤖 AI 玩家思考中...
      </div>

      <!-- AI 错误提示 -->
      <div v-if="aiError" class="ai-error">
        ⚠️ {{ aiError }}
        <button class="ai-retry-btn" @click="callDifyRound()">重试</button>
      </div>

      <!-- AI 发言内容 -->
      <div v-if="aiRoundResult?.speeches?.length > 0 && !isAiRunning" class="ai-speeches">
        <p class="ai-speeches-title">💬 AI 发言内容</p>
        <div 
          v-for="(speech, idx) in aiRoundResult.speeches" 
          :key="idx"
          class="ai-speech-item"
        >
          <span class="ai-speech-name">{{ getPlayerName(speech.playerId) }}</span>
          <span class="ai-speech-text">"{{ speech.text }}"</span>
        </div>
      </div>

      <!-- 统计栏 -->
      <div v-if="aiRoundResult && !isAiRunning" class="stats-bar">
        <div class="stat-item">
          <span class="stat-label">总票数</span>
          <span class="stat-value">{{ totalVotes }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">存活人数</span>
          <span class="stat-value">{{ aliveCount }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">卧底存活</span>
          <span class="stat-value">?</span>
        </div>
      </div>

      <div v-if="aiRoundResult && !isAiRunning" class="voting-list">
        <div 
          v-for="player in sortedVotingPlayers" 
          :key="player.id"
          class="vote-item"
          :class="{ eliminated: player.eliminated }"
        >
          <div class="vote-avatar" :style="{ backgroundColor: player.color }">
            {{ player.avatar }}
          </div>
          <div class="vote-info">
            <div class="vote-name">
              {{ player.name }}
              <span class="role-tag">身份?</span>
            </div>
            <div class="vote-progress">
              <div class="progress-bar" :style="{ width: getVotePercent(player.votes) + '%' }"></div>
            </div>
            <span class="vote-count">{{ player.votes }} 票</span>
          </div>
        </div>
      </div>

      <div v-if="aiRoundResult?.isTie" class="tie-warning ai-tie">
        ⚠️ 平票，本轮无人出局
      </div>

      <!-- AI 投票明细 -->
      <div v-if="aiRoundResult?.votes?.length > 0 && !isAiRunning" class="ai-votes">
        <p class="ai-votes-title">🤖 AI 投票明细</p>
        <div 
          v-for="(vote, idx) in aiRoundResult.votes" 
          :key="idx"
          class="ai-vote-item"
        >
          <span class="ai-vote-voter">{{ getPlayerName(vote.voterId) }}</span>
          <span class="ai-vote-arrow">→</span>
          <span class="ai-vote-target">{{ getPlayerName(vote.targetId) }}</span>
        </div>
      </div>

      <button 
        v-if="!isAiRunning"
        class="main-btn" 
        @click="aiRoundResult?.gameOver ? showResult() : nextRound()"
      >
        {{ aiRoundResult?.gameOver ? '🎉 查看胜负结果' : '➡️ 进入下一轮' }}
      </button>
    </div>

    <div class="page" v-else-if="gamePhase === 'result'">
      <div class="header">
        <div class="emoji">{{ gameWinner === 'civilian' ? '🎉' : '👻' }}</div>
        <h1 class="title">{{ gameWinner === 'civilian' ? '平民胜利！' : '卧底胜利！' }}</h1>
        <p class="subtitle">{{ gameWinner === 'civilian' ? '卧底已全部被找出' : '卧底成功隐藏' }}</p>
        <div class="progress">
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
          <div class="progress-item active"></div>
        </div>
      </div>

      <div class="result-content">
        <div class="words-reveal">
          <div class="word-card civilian">
            <span class="word-type">平民词</span>
            <span class="word-text">{{ civilianWord }}</span>
          </div>
          <div class="word-card spy">
            <span class="word-type">卧底词</span>
            <span class="word-text">{{ spyWord }}</span>
          </div>
        </div>

        <div class="players-reveal">
          <h3 class="reveal-title">📋 所有玩家身份</h3>
          <div class="reveal-grid">
            <div 
              v-for="player in players" 
              :key="player.id"
              class="reveal-card"
              :class="{ 
                spy: player.role === 'spy',
                eliminated: player.eliminated 
              }"
            >
              <div class="reveal-avatar" :style="{ backgroundColor: player.color }">
                {{ player.avatar }}
              </div>
              <div class="reveal-name">{{ player.name }}</div>
              <div class="reveal-role">
                {{ player.role === 'spy' ? '🕵️ 卧底' : '👥 平民' }}
              </div>
              <div class="reveal-word">{{ player.word }}</div>
              <div v-if="player.eliminated" class="reveal-eliminated">已淘汰</div>
            </div>
          </div>
        </div>
      </div>

      <button class="main-btn" @click="restartGame">
        🔄 重新开始
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { HAS_DIFY, AI_MODE_LABEL, DIFY_API_URL, DIFY_API_KEY } from './config'
import { generateRound } from './ai/localEngine'

// 游戏阶段：setup, view-identity, speaking, voting, result
const gamePhase = ref('setup')

// 设置参数
const playerCount = ref(6)
const spyCount = ref(2)
const civilianWord = ref('')
const spyWord = ref('')
const showWords = ref(true)
const gameWinner = ref('')

// 玩家数据
const players = reactive([])
const viewingPlayer = ref(null)

// 发言相关
const currentSpeakerIndex = ref(0)

// 投票相关
const tiePlayers = ref([])

// AI 相关（Dify 配置来自环境变量，见 src/config.js；没配置时走本地引擎）
const isAiRunning = ref(false)
const aiError = ref('')
const round = ref(1)
const speechHistory = ref('')
const voteHistory = ref('')
const aiRoundResult = ref(null)
const playerSpeeches = reactive({})
const playerVotes = reactive({})

// 词语库（至少15组）
const wordLibrary = [
  { civilian: '咖啡', spy: '奶茶' },
  { civilian: '饺子', spy: '包子' },
  { civilian: '钢琴', spy: '电子琴' },
  { civilian: '围巾', spy: '围脖' },
  { civilian: '牙刷', spy: '牙膏' },
  { civilian: '篮球', spy: '足球' },
  { civilian: '米饭', spy: '面条' },
  { civilian: '眼镜', spy: '墨镜' },
  { civilian: '牛奶', spy: '豆浆' },
  { civilian: '可乐', spy: '雪碧' },
  { civilian: '手机', spy: '电话' },
  { civilian: '土豆', spy: '红薯' },
  { civilian: '白菜', spy: '生菜' },
  { civilian: '火车', spy: '地铁' },
  { civilian: '老虎', spy: '狮子' },
  { civilian: '苹果', spy: '梨子' },
  { civilian: '黑板', spy: '白板' },
  { civilian: '鼠标', spy: '键盘' },
  { civilian: '手表', spy: '闹钟' },
  { civilian: '雨伞', spy: '雨衣' }
]

// 头像和颜色
const avatars = ['😀', '😎', '🥳', '🤓', '😜', '🤩', '😇', '🤗']
const colors = ['#FFD93D', '#6BCBFF', '#FF85A2', '#7ED957', '#A78BFA', '#FF9F43', '#5CD85C', '#E84393']

// 计算属性
const canStart = computed(() => {
  return civilianWord.value.trim() && spyWord.value.trim()
})

const allViewed = computed(() => {
  return players.length > 0 && players.every(p => p.viewed)
})

const alivePlayers = computed(() => {
  return players.filter(p => !p.eliminated)
})

const aliveCount = computed(() => {
  return alivePlayers.value.length
})

const spyAliveCount = computed(() => {
  return alivePlayers.value.filter(p => p.role === 'spy').length
})

const currentSpeaker = computed(() => {
  const alive = alivePlayers.value
  return alive[currentSpeakerIndex.value] || null
})

const allSpeaked = computed(() => {
  return alivePlayers.value.every(p => p.speaked)
})

const totalVotes = computed(() => {
  return players.reduce((sum, p) => sum + p.votes, 0)
})

const sortedVotingPlayers = computed(() => {
  return [...players].filter(p => !p.eliminated).sort((a, b) => b.votes - a.votes)
})

// 方法
const toggleWords = () => {
  showWords.value = !showWords.value
}

const randomWords = () => {
  const randomPair = wordLibrary[Math.floor(Math.random() * wordLibrary.length)]
  civilianWord.value = randomPair.civilian
  spyWord.value = randomPair.spy
}

const startGame = () => {
  if (!canStart.value) return
  
  // 清空之前的玩家数据
  players.length = 0
  
  // 重置 Dify 状态
  isAiRunning.value = false
  aiError.value = ''
  round.value = 1
  speechHistory.value = ''
  voteHistory.value = ''
  aiRoundResult.value = null
  Object.keys(playerSpeeches).forEach(k => delete playerSpeeches[k])
  Object.keys(playerVotes).forEach(k => delete playerVotes[k])
  
  // 创建玩家
  for (let i = 0; i < playerCount.value; i++) {
    players.push({
      id: i + 1,
      name: `成员${i + 1}`,
      avatar: avatars[i],
      color: colors[i],
      role: 'civilian',
      word: '',
      viewed: false,
      eliminated: false,
      speaked: false,
      votes: 0
    })
  }
  
  // 随机分配卧底身份（洗牌算法）
  const indices = [...Array(playerCount.value).keys()]
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]]
  }
  
  // 前 spyCount 个成为卧底
  for (let i = 0; i < spyCount.value; i++) {
    players[indices[i]].role = 'spy'
  }
  
  // 分配词语
  players.forEach(player => {
    player.word = player.role === 'spy' ? spyWord.value : civilianWord.value
  })
  
  // 进入身份与词语分配展示页
  gamePhase.value = 'view-identity'
}

const startAiRound = () => {
  // 进入投票页并调用 Dify 开始 AI 发言与投票
  gamePhase.value = 'voting'
  callDifyRound()
}

const showResult = () => {
  gamePhase.value = 'result'
}

const toggleViewIdentity = (playerId) => {
  if (viewingPlayer.value === playerId) {
    viewingPlayer.value = null
    players.find(p => p.id === playerId).viewed = true
  } else {
    viewingPlayer.value = playerId
  }
}

const startSpeaking = () => {
  gamePhase.value = 'speaking'
  currentSpeakerIndex.value = 0
  players.forEach(p => p.speaked = false)
}

const nextSpeaker = () => {
  if (allSpeaked.value) {
    callDifyRound()
    return
  }
  
  if (currentSpeaker.value) {
    currentSpeaker.value.speaked = true
  }
  
  currentSpeakerIndex.value++
  
  if (currentSpeakerIndex.value >= alivePlayers.value.length) {
    currentSpeakerIndex.value = 0
  }
}

const nextRound = () => {
  // 先应用上一轮淘汰结果（延迟到此处，保证本轮投票页已展示被淘汰玩家）
  if (aiRoundResult.value && aiRoundResult.value.eliminatedPlayer && !aiRoundResult.value.isTie) {
    const eliminated = players.find(p => p.id === aiRoundResult.value.eliminatedPlayer)
    if (eliminated) {
      eliminated.eliminated = true
    }
  }

  // 重置票数
  players.forEach(p => {
    p.votes = 0
  })
  tiePlayers.value = []

  // 清理 AI 本局数据
  Object.keys(playerSpeeches).forEach(k => delete playerSpeeches[k])
  Object.keys(playerVotes).forEach(k => delete playerVotes[k])
  aiRoundResult.value = null

  // 直接调用下一轮 Dify
  callDifyRound()
}

const startVoting = () => {
  gamePhase.value = 'voting'
  players.forEach(p => p.votes = 0)
  tiePlayers.value = []
}

/** 调 Dify 工作流，拿到它约定的 JSON */
const requestDifyResult = async (spies) => {
  const alive = alivePlayers.value
  const body = {
      inputs: {
        normal_word: civilianWord.value,
        spy_word: spyWord.value,
        spy_id: spies[0].id,
        spy_ids: spies.map((p) => p.id).join(','),
        round: round.value,
        alive_players: alive.map((p) => p.id).join(','),
        speech_history: speechHistory.value,
        vote_history: voteHistory.value
      },
      query: `开始第${round.value}轮`,
      response_mode: 'blocking',
      user: 'undercover-local-user'
    }

    const response = await fetch(DIFY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIFY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    return JSON.parse(data.answer)
}

/** 把一轮结果落到界面上（Dify 和本地引擎共用） */
const applyRoundResult = (result) => {
    aiRoundResult.value = result

    // 获取存活玩家 ID 集合，用于过滤无效投票
    const alivePlayerIds = new Set(alivePlayers.value.map(p => p.id))

    // 保存 AI 发言
    if (result.speeches) {
      result.speeches.forEach(s => {
        playerSpeeches[s.playerId] = s.text
      })
    }

    // 清理上一轮 AI 投票
    Object.keys(playerVotes).forEach(k => delete playerVotes[k])

    // 重置所有玩家票数
    players.forEach(p => p.votes = 0)

    // 保存 AI 投票原始数据（原样存储，不筛选）
    if (result.votes) {
      result.votes.forEach(v => {
        playerVotes[v.voterId] = v.targetId
      })
    }

    // 统计有效票数：只接受存活玩家之间的投票
    if (result.votes) {
      result.votes.forEach(v => {
        if (alivePlayerIds.has(v.voterId) && alivePlayerIds.has(v.targetId)) {
          const target = players.find(p => p.id === v.targetId)
          if (target) {
            target.votes = (target.votes || 0) + 1
          }
        }
      })
    }

    // 处理淘汰：平票时不淘汰任何人
    // 淘汰延迟到 nextRound() 执行，确保本轮投票页能展示被淘汰玩家的票数
    if (result.isTie) {
      // 平票，本轮无人出局
    }

    // 更新历史
    speechHistory.value = result.nextSpeechHistory || ''
    if (result.voteSummary) {
      voteHistory.value = voteHistory.value
        ? voteHistory.value + '\n' + result.voteSummary
        : result.voteSummary
    }

    // 检查游戏结果
    // 不直接跳转，先在投票页展示结果，由用户点击按钮决定下一步
    if (result.gameOver) {
      gameWinner.value = result.winner === 'civilian' ? 'civilian' : 'spy'
    } else {
      round.value++
    }
    // 保持在 voting 页面展示结果
    gamePhase.value = 'voting'
}

/** 开始一轮：配了 Dify 就走工作流，没配就用本地引擎 */
const callDifyRound = async () => {
  isAiRunning.value = true
  aiError.value = ''

  try {
    const spies = players.filter((p) => p.role === 'spy')
    if (spies.length === 0) {
      throw new Error('未找到卧底玩家')
    }

    const result = HAS_DIFY
      ? await requestDifyResult(spies)
      : generateRound({
          players,
          round: round.value,
          speechHistory: speechHistory.value
        })

    applyRoundResult(result)
  } catch (err) {
    console.error('AI 回合失败:', err)
    aiError.value = err.message || 'AI请求失败，请检查网络连接'
  } finally {
    isAiRunning.value = false
  }
}

const changeVote = (playerId, delta) => {
  const player = players.find(p => p.id === playerId)
  if (player && !player.eliminated) {
    player.votes = Math.max(0, player.votes + delta)
  }
}

const getVotePercent = (votes) => {
  if (totalVotes.value === 0) return 0
  return (votes / totalVotes.value) * 100
}

const getPlayerName = (playerId) => {
  const player = players.find(p => p.id === playerId)
  return player ? player.name : `成员${playerId}`
}

const revealResult = () => {
  if (totalVotes.value === 0) return
  
  const alive = alivePlayers.value
  const maxVotes = Math.max(...alive.map(p => p.votes))
  const votedPlayers = alive.filter(p => p.votes === maxVotes)
  
  if (votedPlayers.length > 1) {
    tiePlayers.value = votedPlayers
    return
  }
  
  tiePlayers.value = []
  const eliminatedPlayer = votedPlayers[0]
  eliminatedPlayer.eliminated = true
  
  // 检查胜负
  const checkResult = checkGameResult()
  if (checkResult) {
    gameWinner.value = checkResult
    gamePhase.value = 'result'
  } else {
    // 继续游戏，进入下一轮发言
    players.forEach(p => {
      p.speaked = false
      p.votes = 0
    })
    currentSpeakerIndex.value = 0
    
    const nextAlive = alivePlayers.value
    const currentIndex = nextAlive.findIndex(p => p.id === currentSpeaker.value?.id)
    currentSpeakerIndex.value = currentIndex >= 0 ? currentIndex : 0
    
    gamePhase.value = 'speaking'
  }
}

// 胜负判断逻辑
const checkGameResult = () => {
  const alive = alivePlayers.value
  const spyAlive = alive.filter(p => p.role === 'spy')
  
  // 卧底全部被淘汰 → 平民胜利
  if (spyAlive.length === 0) {
    return 'civilian'
  }
  
  // 存活人数 <= 卧底人数 × 2 → 卧底胜利（卧底已无法被投出）
  if (alive.length <= spyAlive.length * 2) {
    return 'spy'
  }
  
  return null
}

const restartGame = () => {
  gamePhase.value = 'setup'
  gameWinner.value = ''
  viewingPlayer.value = null
  currentSpeakerIndex.value = 0
  players.length = 0
  tiePlayers.value = []
  // 重置 Dify 状态
  isAiRunning.value = false
  aiError.value = ''
  round.value = 1
  speechHistory.value = ''
  voteHistory.value = ''
  aiRoundResult.value = null
  Object.keys(playerSpeeches).forEach(k => delete playerSpeeches[k])
  Object.keys(playerVotes).forEach(k => delete playerVotes[k])
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background: radial-gradient(ellipse at 50% 0%, #101c33 0%, #0b1526 70%);
  min-height: 100vh;
  color: #fff;
}

.game-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.header {
  text-align: center;
  margin-bottom: 30px;
}

.emoji {
  font-size: 48px;
  margin-bottom: 10px;
}

.title {
  font-size: 28px;
  background: linear-gradient(90deg, #ff5f6d, #ff8c5a);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 14px;
  color: #8892a6;
  margin-bottom: 20px;
}

.ai-mode-tag {
  display: inline-block;
  margin: -8px 0 18px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: #8892a6;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.progress {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.progress-item {
  width: 32px;
  height: 6px;
  background: #2d3a4f;
  border-radius: 3px;
  transition: all 0.3s ease;
}

.progress-item.active {
  background: linear-gradient(90deg, #ff5f6d, #ff8c5a);
}

/* 设置页 */
.setup-content {
  flex: 1;
}

.section {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #e8eaed;
}

.toggle-icon {
  color: #8892a6;
  font-size: 12px;
}

.number-input {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin: 20px 0;
}

.num-btn {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.num-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.25);
}

.num-value {
  font-size: 36px;
  font-weight: 700;
  color: #fff;
}

.hint {
  text-align: center;
  font-size: 13px;
  color: #6b7280;
}

.highlight {
  color: #ff8c5a;
  font-weight: 600;
}

.words-panel {
  margin-top: 20px;
}

.word-input {
  margin-bottom: 15px;
}

.word-input label {
  display: block;
  font-size: 12px;
  color: #8892a6;
  margin-bottom: 6px;
}

.word-input input {
  width: 100%;
  padding: 12px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  font-size: 16px;
  outline: none;
  transition: all 0.2s ease;
}

.word-input input:focus {
  border-color: #ff8c5a;
  background: rgba(255, 255, 255, 0.08);
}

.word-input input::placeholder {
  color: #4b5563;
}

.random-btn {
  width: 100%;
  padding: 12px;
  border-radius: 10px;
  border: none;
  background: linear-gradient(90deg, #ff5f6d, #ff8c5a);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 15px;
}

.random-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.word-list {
  font-size: 12px;
  color: #6b7280;
}

.word-pairs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.word-pair {
  background: rgba(255, 255, 255, 0.05);
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
}

/* 查看身份页 */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  flex: 1;
  padding: 10px;
}

.player-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px 10px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
}

.player-card:hover {
  background: rgba(255, 255, 255, 0.08);
}

.player-card.viewing {
  border-color: #ff8c5a;
  box-shadow: 0 0 20px rgba(255, 140, 90, 0.3);
}

.player-card.viewed {
  border-color: #4ade80;
  box-shadow: 0 0 15px rgba(74, 222, 128, 0.2);
}

.player-card.spy {
  border-color: rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.08);
  cursor: default;
}

.player-card.eliminated {
  opacity: 0.5;
  cursor: not-allowed;
}

.card-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

.card-name {
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 8px;
}

.card-word {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 12px 8px;
  margin-top: 10px;
}

.word-label {
  font-size: 11px;
  color: #8892a6;
  display: block;
  margin-bottom: 4px;
}

.word-value {
  font-size: 20px;
  font-weight: 700;
  color: #ff8c5a;
}

.card-status {
  font-size: 12px;
}

.status-tip {
  color: #6b7280;
}

.status-viewed {
  color: #4ade80;
}

/* 发言页 */
.speaking-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.current-speaker {
  display: flex;
  align-items: center;
  gap: 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 25px 40px;
  margin-bottom: 40px;
}

.speaker-emoji {
  font-size: 48px;
}

.speaker-text {
  text-align: left;
}

.speaker-label {
  font-size: 13px;
  color: #8892a6;
  margin-bottom: 5px;
}

.speaker-name {
  font-size: 24px;
  font-weight: 700;
  color: #fff;
}

.speaking-order {
  width: 100%;
}

.order-label {
  font-size: 14px;
  color: #8892a6;
  text-align: center;
  margin-bottom: 15px;
}

.order-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.order-item {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 10px 20px;
  font-size: 14px;
  color: #e8eaed;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}

.order-item.current {
  border-color: #ff8c5a;
  background: rgba(255, 140, 90, 0.15);
  box-shadow: 0 0 15px rgba(255, 140, 90, 0.2);
}

.order-item.finished {
  opacity: 0.6;
}

.check-icon {
  color: #4ade80;
}

/* 投票页 */
.stats-bar {
  display: flex;
  justify-content: center;
  gap: 30px;
  margin-bottom: 25px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 12px;
  color: #8892a6;
  display: block;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #ff8c5a;
}

.voting-list {
  flex: 1;
  overflow-y: auto;
}

.vote-item {
  display: flex;
  align-items: center;
  gap: 15px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 15px;
  margin-bottom: 12px;
  transition: all 0.2s ease;
}

.vote-item:hover {
  background: rgba(255, 255, 255, 0.08);
}

.vote-item.eliminated {
  opacity: 0.4;
}

.vote-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}

.vote-info {
  flex: 1;
}

.vote-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 6px;
}

.role-tag {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 10px;
  color: #6b7280;
}

.vote-progress {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 4px;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #ff5f6d, #ff8c5a);
  border-radius: 2px;
  transition: width 0.3s ease;
}

.vote-count {
  font-size: 12px;
  color: #8892a6;
}

.vote-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.vote-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.vote-btn.minus {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.vote-btn.minus:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.3);
}

.vote-btn.plus {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
}

.vote-btn.plus:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.3);
}

.vote-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.vote-num {
  font-size: 18px;
  font-weight: 700;
  color: #ffd700;
  min-width: 30px;
  text-align: center;
}

.tie-warning {
  text-align: center;
  color: #fbbf24;
  font-size: 14px;
  padding: 12px;
  background: rgba(251, 191, 36, 0.1);
  border-radius: 8px;
  margin-bottom: 15px;
}

/* 结算页 */
.result-content {
  flex: 1;
  padding: 20px;
}

.words-reveal {
  display: flex;
  gap: 15px;
  margin-bottom: 30px;
}

.word-card {
  flex: 1;
  border-radius: 16px;
  padding: 25px 20px;
  text-align: center;
}

.word-card.civilian {
  background: linear-gradient(135deg, rgba(74, 222, 128, 0.15), rgba(74, 222, 128, 0.05));
  border: 1px solid rgba(74, 222, 128, 0.3);
}

.word-card.spy {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(239, 68, 68, 0.05));
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.word-type {
  font-size: 12px;
  color: #8892a6;
  display: block;
  margin-bottom: 8px;
}

.word-text {
  font-size: 28px;
  font-weight: 700;
  color: #fff;
}

.players-reveal {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
}

.reveal-title {
  font-size: 16px;
  font-weight: 600;
  color: #e8eaed;
  margin-bottom: 20px;
  text-align: center;
}

.reveal-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.reveal-card {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 15px 10px;
  text-align: center;
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
}

.reveal-card.spy {
  border-color: rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.08);
}

.reveal-card.eliminated {
  opacity: 0.6;
}

.reveal-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  margin: 0 auto 10px;
}

.reveal-name {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 5px;
}

.reveal-role {
  font-size: 12px;
  color: #8892a6;
  margin-bottom: 5px;
}

.reveal-word {
  font-size: 14px;
  font-weight: 600;
  color: #ff8c5a;
}

.reveal-eliminated {
  position: absolute;
  top: 5px;
  right: 5px;
  font-size: 10px;
  color: #ef4444;
}

/* 主按钮 */
.main-btn {
  width: 100%;
  padding: 18px;
  border-radius: 16px;
  border: none;
  background: linear-gradient(90deg, #ff5f6d, #ff8c5a);
  color: #fff;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: 20px;
}

.main-btn:hover:not(:disabled) {
  opacity: 0.92;
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(255, 95, 109, 0.3);
}

.main-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* AI 错误提示 */
.ai-error {
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 12px;
  padding: 14px 18px;
  margin-bottom: 16px;
  color: #fca5a5;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ai-retry-btn {
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  color: #fca5a5;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.ai-retry-btn:hover {
  background: rgba(239, 68, 68, 0.3);
}

/* AI 发言展示 */
.ai-speeches {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 16px;
}

.ai-speeches-title {
  font-size: 14px;
  color: #a78bfa;
  font-weight: 600;
  margin-bottom: 12px;
}

.ai-speech-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.ai-speech-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.ai-speech-name {
  font-size: 13px;
  font-weight: 600;
  color: #e8eaed;
  background: rgba(255, 255, 255, 0.08);
  padding: 3px 10px;
  border-radius: 10px;
  white-space: nowrap;
  flex-shrink: 0;
}

.ai-speech-text {
  font-size: 14px;
  color: #c4b5fd;
  line-height: 1.5;
}

/* AI 加载状态 */
.ai-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: #a78bfa;
  font-size: 15px;
  font-weight: 500;
  background: rgba(167, 139, 250, 0.08);
  border: 1px solid rgba(167, 139, 250, 0.2);
  border-radius: 14px;
  margin-bottom: 16px;
}

.ai-loading.full {
  padding: 60px 20px;
  font-size: 17px;
  flex-direction: column;
  gap: 16px;
  margin: 40px 0;
}

.ai-loading.full .ai-loading-spinner {
  width: 36px;
  height: 36px;
  border-width: 3px;
}

.ai-loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(167, 139, 250, 0.3);
  border-top-color: #a78bfa;
  border-radius: 50%;
  animation: ai-spin 0.8s linear infinite;
}

@keyframes ai-spin {
  to {
    transform: rotate(360deg);
  }
}

/* AI 投票明细 */
.ai-votes {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 16px;
}

.ai-votes-title {
  font-size: 14px;
  color: #fbbf24;
  font-weight: 600;
  margin-bottom: 12px;
}

.ai-vote-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 14px;
}

.ai-vote-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.ai-vote-voter {
  color: #e8eaed;
  font-weight: 500;
  background: rgba(255, 255, 255, 0.08);
  padding: 3px 10px;
  border-radius: 10px;
}

.ai-vote-arrow {
  color: #fbbf24;
  font-weight: 700;
}

.ai-vote-target {
  color: #fca5a5;
  font-weight: 600;
  background: rgba(239, 68, 68, 0.12);
  padding: 3px 10px;
  border-radius: 10px;
}

/* 响应式 */
@media (max-width: 480px) {
  .cards-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .reveal-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .current-speaker {
    flex-direction: column;
    text-align: center;
    padding: 20px;
  }
  
  .speaker-text {
    text-align: center;
  }
  
  .title {
    font-size: 24px;
  }
  
  .stats-bar {
    gap: 20px;
  }
}
</style>
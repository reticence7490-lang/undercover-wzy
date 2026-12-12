import test from 'node:test'
import assert from 'node:assert/strict'
import { generateRound } from '../src/ai/localEngine.js'

const ALIVE = 6

function makePlayers(count = ALIVE, spyIds = [2]) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `成员${i + 1}`,
    role: spyIds.includes(i + 1) ? 'spy' : 'civilian',
    eliminated: false
  }))
}

test('每个存活玩家都有且只有一条发言', () => {
  for (let i = 0; i < 50; i += 1) {
    const players = makePlayers()
    const result = generateRound({ players, round: 1, speechHistory: '' })
    assert.equal(result.speeches.length, ALIVE)
    const ids = result.speeches.map((s) => s.playerId).sort((a, b) => a - b)
    assert.deepEqual(ids, [1, 2, 3, 4, 5, 6])
    result.speeches.forEach((s) => assert.ok(s.text.length > 0))
  }
})

test('投票只发生在存活玩家之间，且不投自己', () => {
  for (let i = 0; i < 100; i += 1) {
    const players = makePlayers()
    const result = generateRound({ players, round: 1, speechHistory: '' })
    assert.equal(result.votes.length, ALIVE)
    const aliveIds = new Set(players.filter((p) => !p.eliminated).map((p) => p.id))
    result.votes.forEach((v) => {
      assert.ok(aliveIds.has(v.voterId), '投票人必须存活')
      assert.ok(aliveIds.has(v.targetId), '被投人必须存活')
      assert.notEqual(v.voterId, v.targetId, '不能投自己')
    })
  }
})

test('isTie 与 eliminatedPlayer 一致，胜负判定自洽', () => {
  for (let i = 0; i < 200; i += 1) {
    const players = makePlayers()
    const result = generateRound({ players, round: 1, speechHistory: '' })

    if (result.isTie) {
      assert.equal(result.eliminatedPlayer, null)
    } else {
      assert.ok(result.eliminatedPlayer !== null)
    }

    const outIds = new Set(result.eliminatedPlayer === null ? [] : [result.eliminatedPlayer])
    const rest = players.filter((p) => !outIds.has(p.id))
    const spiesLeft = rest.filter((p) => p.role === 'spy').length

    // 与 App.vue checkGameResult 同一条规则
    const expectedOver = spiesLeft === 0 || rest.length <= spiesLeft * 2

    if (result.gameOver) {
      assert.ok(expectedOver, '引擎判结束，App 的规则也必须判结束')
      assert.equal(result.winner, spiesLeft === 0 ? 'civilian' : 'spy')
    } else {
      assert.equal(result.winner, undefined)
      assert.ok(spiesLeft > 0 && rest.length > spiesLeft * 2)
    }
  }
})

test('发言历史会累积，并带上玩家名字', () => {
  const players = makePlayers()
  const first = generateRound({ players, round: 1, speechHistory: '' })
  const second = generateRound({
    players,
    round: 2,
    speechHistory: first.nextSpeechHistory
  })
  assert.equal(first.nextSpeechHistory.split('\n').length, ALIVE)
  assert.equal(second.nextSpeechHistory.split('\n').length, ALIVE * 2)
  for (let id = 1; id <= ALIVE; id += 1) {
    assert.ok(second.nextSpeechHistory.includes(`成员${id}：`))
  }
})

test('已淘汰的玩家不再发言和投票', () => {
  const players = makePlayers(6, [2, 4])
  players[0].eliminated = true
  players[3].eliminated = true
  const result = generateRound({ players, round: 2, speechHistory: '' })
  const ids = result.speeches.map((s) => s.playerId)
  assert.ok(!ids.includes(1) && !ids.includes(4))
  result.votes.forEach((v) => {
    assert.ok(![1, 4].includes(v.voterId))
  })
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  readSave,
  monthly,
  nextMonth,
  advance,
  chance,
  need,
  recruit,
  trial,
  resolveEvent,
  partyPower,
  target,
  choices,
  brew,
  brewCost,
  learn,
  forge,
  upgrade,
} from '../src/game.js'

test('income matches preview and an outstanding encounter is resolved only once', () => {
  const s = newGame(),
    pay = monthly(s),
    old = { ...s }
  const r = nextMonth(s, () => 0)
  for (const k of Object.keys(pay)) assert.equal(s[k] - old[k], pay[k])
  assert.deepEqual(r.ready, [0])
  const copy = readSave(JSON.stringify(s))
  assert.equal(nextMonth(copy), undefined)
  assert.equal(resolveEvent(copy, 1), true)
  assert.equal(resolveEvent(copy, 1), false)
  assert.equal(copy.jade, s.jade + 60)
})
test('breakthrough failure pays once and preserves progress, steady option cannot fail', () => {
  const s = newGame(),
    d = s.roster[0]
  assert.equal(advance(s, d, true), null)
  d.xp = need(d)
  assert.equal(
    advance(s, d, false, () => 0.9999),
    false
  )
  assert.equal(s.pill, 1)
  assert.equal(d.xp, need(d))
  assert.equal(chance(s, d), 100)
  assert.equal(advance(s, d, true), null)
  s.pill++
  assert.equal(advance(s, d, true), true)
  assert.deepEqual([d.rank, d.xp, d.pity, s.pill], [1, 0, 0, 0])
})
test('roster capacity, duplicate, costs and bad imports', () => {
  const s = newGame()
  assert.ok(recruit(s, 3))
  assert.equal(recruit(s, 3), false)
  assert.equal(recruit(s, 4), false)
  assert.equal(s.jade, 270)
  assert.deepEqual(s, readSave(JSON.stringify(s)))
  for (const bad of [
    { party: [0, 1, 1] },
    { roster: [] },
    { jade: -1 },
    { level: {} },
    { pending: 8 },
    { month: null },
    { party: [1, 2, 999] },
  ])
    assert.throws(() => readSave(JSON.stringify({ ...s, ...bad })))
  assert.throws(() => readSave('broken'))
})
test('all encounters allow a free choice and repeat settlement cannot mint rewards', () => {
  for (const i of choices.keys()) {
    const s = newGame()
    s.jade = s.herb = s.pill = s.fame = 0
    s.pending = i
    assert.ok(resolveEvent(s, 1))
    const r = trial(s)
    assert.ok(r)
    assert.equal(trial(s), undefined)
    const reload = readSave(JSON.stringify(s))
    assert.equal(trial(reload), undefined)
  }
})
test('first trial requires training, but can be cleared in one month', () => {
  const s = newGame()
  assert.ok(partyPower(s, s.party) < target(s))
  nextMonth(s, () => 0)
  resolveEvent(s, 1)
  advance(s, s.roster[0], true)
  assert.ok(trial(s).won)
  assert.equal(s.stage, 1)
})
test('costs and study caps are enforced', () => {
  const s = newGame(),
    d = s.roster[0]
  assert.equal(brew(s, -1), false)
  assert.equal(brew(s, 4), false)
  assert.ok(brew(s, 2))
  assert.equal(s.herb, 8)
  assert.equal(learn(s, d, 'sword'), true)
  assert.equal(learn(s, d, 'sword'), false)
  assert.ok(upgrade(s, 'library'))
  assert.ok(learn(s, d, 'sword'))
  assert.equal(s.jade, 60)
  assert.equal(forge(s, d), false)
})
test('campaign can finish on normal monthly income with no save editing', (t) => {
  let s = newGame()
  for (let m = 0; m < 300 && s.stage < 10; m++) {
    if (partyPower(s, s.party) >= target(s)) trial(s)
    if (s.roster.length === 3) recruit(s, 4)
    if (s.roster.length === 4) upgrade(s, 'hall')
    if (s.roster.length === 4) recruit(s, 6)
    for (const place of ['garden', 'library', 'arena', 'furnace']) upgrade(s, place)
    brew(s, Math.floor(s.herb / brewCost(s)))
    for (const d of s.roster) {
      if (d.id === 4) {
        d.job = 'trade'
        continue
      }
      if (d.id === 6) {
        d.job = 'farm'
        continue
      }
      for (const book of ['sword', 'growth', 'earth']) learn(s, d, book)
      forge(s, d)
      advance(s, d, true)
      d.job = d.id === 1 && s.pill < 8 ? 'farm' : 'train'
    }
    nextMonth(s, () => 0.5)
    if (s.pending !== null) resolveEvent(s, 1)
    s = readSave(JSON.stringify(s))
  }
  t.diagnostic('Months ' + s.month + ', stage ' + s.stage + ', power ' + partyPower(s, s.party))
  assert.equal(s.stage, 10)
  assert.equal(trial(s), undefined)
})

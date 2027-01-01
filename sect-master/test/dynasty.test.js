import test from 'node:test'
import { dispatch } from '../src/outings.js'
import assert from 'node:assert/strict'
import {
  newGame,
  readSave,
  capacity,
  upgrade,
  intake,
  recruit,
  retreat,
  resolveEvent,
  partyPower,
  learn,
  forge,
  nextMonth,
  monthly,
  trial,
  harvest,
} from '../src/game.js'
import {
  ageOf,
  lifespan,
  identity,
  relate,
  succeed,
  ascend,
  promote,
  personal,
  dynasty,
  nameOf,
} from '../src/lineage.js'
import { battle, envoy, secret, construction, trainPet, equip, defence, resolveOmen } from '../src/jianghu.js'

const reload = (s) => readSave(JSON.stringify(s))
test('a secret realm encounter survives reload, resolves once and expires next month', () => {
  const initial = newGame()
  battle(initial, 3, 435, false, () => 0.4)
  const s = reload(initial)
  assert.equal(s.omen.id, 0)
  const age = lifespan(s.roster[0])
  assert.ok(resolveOmen(s, 'keep'))
  assert.equal(lifespan(s.roster[0]), age + 2)
  assert.equal(resolveOmen(s, 'share'), undefined)
  const pills = initial.pill
  assert.ok(resolveOmen(initial, 'share'))
  assert.equal(initial.pill, pills + 2)
  pass(s)
  battle(s, 4, 1600)
  assert.ok(s.omen)
  pass(s)
  assert.equal(s.omen, null)
  assert.deepEqual(reload(s), s)
})
function pass(s) {
  const result = nextMonth(s)
  if (s.pending !== null) resolveEvent(s, 1)
  return result
}
test('a V1 sect keeps its original team and receives a grace period even after 100 years', () => {
  const original = newGame()
  for (const k of Object.keys(dynasty())) delete original[k]
  original.version = 1
  original.title = '青岚'
  original.month = 1200
  original.roster[0].rank = 9
  for (const d of original.roster) for (const k of Object.keys(personal())) delete d[k]
  const s = reload(original)
  assert.equal(s.version, 4)
  assert.equal(s.title, original.title)
  assert.deepEqual(s.party, original.party)
  assert.equal(s.roster[0].rank, 9)
  for (const d of s.roster) assert.ok(lifespan(d) - ageOf(s, d) >= 10)
  assert.deepEqual(reload(s), s)
  assert.equal(original.version, 1)
})
test('a thousand disciples train, age and reload with stable identities in one save', (t) => {
  const s = newGame()
  s.jade = 1e6
  while (upgrade(s, 'hall')) {}
  assert.equal(capacity(s), 1000)
  for (let i = 0; i < 10; i++) intake(s, 100)
  assert.equal(s.roster.length, 1000)
  assert.equal(intake(s, 100), 0)
  assert.equal(recruit(s, s.nextId), false)
  const names = s.roster.map((d) => nameOf(d.id))
  assert.equal(new Set(names).size, 1000)
  assert.ok(names.every((n) => n.length <= 3))
  assert.ok(new Set(s.roster.map((m) => identity(m.id).stats[3])).size === 4)
  s.edict = true
  assert.ok(envoy(s, 2))
  const start = performance.now()
  const report = retreat(s, 60)
  t.diagnostic(
    '60 months with 1,000 disciples in ' +
      Math.round(performance.now() - start) +
      ' ms, save bytes ' +
      Buffer.byteLength(JSON.stringify(s))
  )
  assert.equal(report.elapsed, 60)
  assert.ok(report.promoted > 1000)
  assert.deepEqual(reload(s), s)
  assert.deepEqual(
    reload(s).roster.map((d) => nameOf(d.id)),
    names
  )
})
test('mentor and companion bonds affect harvest and formation, invalid links are rejected', () => {
  const s = newGame(),
    [a, b, c] = s.roster
  assert.equal(promote(s, a), false)
  a.rank = 2
  assert.ok(promote(s, a))
  const prior = harvest(s, b).xp
  assert.ok(relate(s, b, a, 'teacher'))
  assert.equal(harvest(s, b).xp, prior + 12)
  b.rank = 3
  assert.ok(promote(s, b))
  assert.equal(relate(s, a, b, 'teacher'), false)
  const power = partyPower(s, s.party)
  assert.ok(relate(s, b, c, 'tea'))
  assert.ok(relate(s, b, c, 'tea'))
  assert.ok(relate(s, b, c, 'mate'))
  assert.equal(partyPower(s, s.party), power + 110)
  assert.deepEqual(reload(s), s)
  const bad = structuredClone(s)
  bad.roster[1].peer = null
  assert.throws(() => reload(bad))
  assert.ok(relate(s, b, c, 'separate'))
  assert.ok(relate(s, b, c, 'duel'))
  assert.equal(partyPower(s, s.party), power - 40)
  assert.ok(relate(s, b, c, 'separate'))
  assert.equal(c.peer, null)
  a.teacher = b.id
  assert.throws(() => reload(s))
})
test('diplomacy prevents a raid, allies and wards support defence, annexation brings tribute', () => {
  const s = newGame()
  assert.equal(retreat(s, 12).elapsed, 11)
  assert.equal(s.assault, 2)
  assert.equal(retreat(s, 12), undefined)
  assert.ok(envoy(s, 2))
  assert.equal(envoy(s, 2), false)
  assert.equal(s.assault, null)
  pass(s)
  assert.equal(s.warLosses, 0)
  const base = defence(s, 0)
  assert.ok(envoy(s, 0))
  pass(s)
  assert.ok(envoy(s, 0))
  assert.equal(defence(s, 0), base + 90)
  assert.ok(construction(s, 'ward'))
  assert.equal(defence(s, 0), base + 270)
  const before = monthly(s).jade
  assert.ok(battle(s, 2, 4000).won)
  assert.equal(monthly(s).jade, before + 80)
  assert.equal(battle(s, 3, 1000), undefined)
  pass(s)
  assert.equal(battle(s, 2, 4000), undefined)
  assert.deepEqual(reload(s), s)
})
test('an unanswered invasion resolves once, defence can win or lose, and wages never make jade negative', () => {
  for (const defended of [false, true]) {
    const s = newGame()
    retreat(s, 12)
    if (defended) s.estates.ward = 4
    pass(s)
    assert.equal(s.warWins, Number(defended))
    assert.equal(s.warLosses, Number(!defended))
    assert.equal(s.assault, null)
    pass(s)
    assert.equal(s.warWins + s.warLosses, 1)
  }
  const s = newGame()
  s.level.hall = 10
  s.jade = 3000
  intake(s, 100)
  s.jade = 0
  for (const d of s.roster) d.job = 'farm'
  nextMonth(s)
  assert.equal(s.jade, 0)
  assert.deepEqual(reload(s), s)
})
test('all three seals require victories, mutually exclusive endings pay once, equipment and beast have caps', () => {
  const s = newGame()
  assert.equal(secret(s, 'open'), false)
  assert.equal(battle(s, 5, 0, true), undefined)
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  assert.equal(s.ore, 0)
  assert.deepEqual(s.visits, [0, 0, 0])
  pass(s)
  assert.equal(s.ore, 4)
  assert.ok(!battle(s, 3, 1).won)
  for (let i = 3; i <= 5; i++) {
    pass(s)
    assert.ok(battle(s, i, 3300).won)
  }
  assert.ok(secret(s, 'open'))
  const other = reload(s)
  assert.ok(secret(s, 'light'))
  assert.ok(secret(other, 'seal'))
  assert.equal(other.ore, s.ore)
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  assert.ok(dispatch(other, other.roster[0], 'ore'))
  pass(s)
  pass(other)
  assert.equal(other.ore - s.ore, 1)
  assert.equal(secret(s, 'seal'), false)
  assert.equal(partyPower(other, other.party) - partyPower(s, s.party), 260)
  assert.ok(construction(s, 'forge'))
  assert.ok(equip(s, s.roster[0]))
  assert.equal(equip(s, s.roster[0]), false)
  assert.ok(construction(s, 'beast'))
  assert.ok(trainPet(s))
  assert.equal(trainPet(s), false)
})
test('ageing removes the deceased from party and bonds, honouring a chosen heir', () => {
  const s = newGame(),
    [a, b, c] = s.roster
  a.rank = 3
  a.post = 1
  assert.ok(succeed(s, a))
  assert.ok(relate(s, b, a, 'teacher'))
  assert.ok(relate(s, a, c, 'tea'))
  s.heir = c.id
  s.month = 12 * (lifespan(a) - identity(a.id).age) - 1
  b.since = c.since = s.month
  const result = pass(s)
  assert.ok(result.lines.length >= 2)
  assert.equal(s.master, c.id)
  assert.equal(s.generation, 3)
  assert.equal(b.teacher, null)
  assert.equal(c.peer, null)
  assert.ok(!s.party.includes(a.id))
  assert.equal(s.archive[0].reason, 'old')
  assert.equal(recruit(s, 0), false)
  assert.deepEqual(reload(s), s)
})
test('ascension is irreversible, records its legacy and supports the next generation', () => {
  const s = newGame(),
    [a, b] = s.roster
  a.rank = 29
  assert.ok(succeed(s, a))
  s.heir = b.id
  assert.equal(ascend(s, a), false)
  s.stage = 10
  assert.ok(ascend(s, a))
  assert.equal(ascend(s, a), false)
  assert.equal(s.master, 1)
  assert.equal(s.ascensions, 1)
  assert.equal(s.ancestry[0].reason, 'ascend')
  assert.deepEqual(reload(s), s)
})
test('a normal game can open the hidden story and ascend with no edited stats', (t) => {
  const s = newGame()
  s.edict = true
  envoy(s, 2)
  for (let i = 0; i < 400; i++) {
    const power = partyPower(s, s.party)
    if (s.stage < 10) trial(s)
    for (const k of ['arena', 'garden', 'furnace', 'library']) upgrade(s, k)
    for (const disciple of s.roster) {
      learn(s, disciple, 'sword')
      learn(s, disciple, 'earth')
      forge(s, disciple)
    }
    const zone = s.visits.findIndex((x) => x === 0)
    if (zone !== -1) battle(s, zone + 3, power)
    if (s.visits.every(Boolean) && !s.secret) {
      secret(s, 'open')
      secret(s, 'seal')
    }
    if (s.stage === 10 && s.roster[0].rank === 29) break
    pass(s)
  }
  t.diagnostic('Ascension at month ' + s.month)
  assert.equal(s.secret, 2)
  assert.equal(s.stage, 10)
  assert.ok(ascend(s, s.roster[0]))
  assert.deepEqual(reload(s), s)
})

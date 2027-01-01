import test from 'node:test'
import assert from 'node:assert/strict'
import { chance, forge, harvest, monthly, newGame, partyPower, readSave, strength } from '../src/game.js'
import { equip, construction } from '../src/jianghu.js'
import {
  recipes,
  qualityPower,
  tierPower,
  odds,
  traitCounts,
  traitRange,
  itemBonus,
  gearBonus,
  gearOrder,
  equipped,
  smith,
  choosePiece,
} from '../src/artifice.js'

const reload = (s) => readSave(JSON.stringify(s))
const loaded = () => {
  const s = newGame()
  s.estates.forge = 5
  Object.assign(s, {
    jade: 5000,
    herb: 200,
    ore: 100,
    timber: 100,
    iceJade: 100,
    ember: 100,
    stardust: 100,
    pill: 20,
  })
  return s
}
const zero = () => 0
const high = () => 0.99999999

test('no workshop needed for a first sword; locked recipes, cancelled previews and stale orders cost nothing', () => {
  const s = newGame(),
    d = s.roster[0],
    initial = structuredClone(s)
  const preview = gearOrder(s, d, 'breeze')
  assert.deepEqual(preview.price, { jade: 75 })
  assert.equal(gearOrder(s, d, 'breeze', true), null)
  assert.equal(gearOrder(s, d, 'missing'), null)
  for (const id of ['frost', 'phoenix', 'bronze', 'lotus', 'moon']) {
    const order = gearOrder(s, d, id)
    assert.equal(order.blocked, 'shop')
    assert.equal(smith(s, d, order), false)
  }
  assert.equal(smith(s, s.roster[1], preview), false)
  assert.equal(smith(s, { ...d }, preview), false)
  assert.deepEqual(s, initial)
  s.jade = 74
  assert.equal(smith(s, d, preview), false)
  assert.equal(s.jade, 74)
  s.jade = 360
  assert.ok(smith(s, d, preview, zero))
  assert.equal(s.jade, 285)
  assert.equal(smith(s, d, preview, zero), false)
  assert.equal(d.weapon, 1)
  assert.equal(gearOrder(s, d, 'breeze').blocked, 'shop')
  assert.ok(construction(s, 'forge'))
  assert.equal(gearOrder(s, d, 'bronze').blocked, 'cost')
  assert.equal(gearOrder(s, d, 'phoenix').blocked, 'shop')
  assert.equal(s.jade, 105)
})

test('all eighteen recipes pay exact ingredients, apply their fixed effect and roll a piece in the correct slot', () => {
  assert.equal(Object.keys(recipes).length, 18)
  for (const [id, { cost, slot, gift }] of Object.entries(recipes)) {
    const s = loaded(),
      d = s.roster[0],
      before = { ...s }
    for (const resource of Object.keys(cost)) {
      s[resource] = cost[resource] - 1
      const limited = structuredClone(s)
      assert.equal(smith(s, d, gearOrder(s, d, id)), false)
      assert.deepEqual(s, limited)
      s[resource] = before[resource]
    }
    assert.ok(smith(s, d, gearOrder(s, d, id), zero))
    for (const k of ['jade', 'herb', 'ore', 'pill', 'timber', 'ember', 'iceJade', 'stardust'])
      assert.equal(s[k], before[k] - (cost[k] || 0))
    const piece = equipped(d, slot)
    assert.deepEqual(piece, { recipe: id, quality: 0, traits: [['power', 5]] })
    assert.equal(d[slot], 1)
    if (gift) assert.equal(itemBonus(piece, gift[0]), gift[1] + (gift[0] === 'power' ? 5 : 0))
    assert.deepEqual(s, reload(s))
  }
})

test('each displayed probability matches the rolls, including exact boundaries; quality controls slots and ranges', () => {
  for (let level = 0; level <= 5; level++) {
    for (const id of Object.keys(recipes)) {
      const s = loaded()
      s.estates.forge = level
      const forecast = odds(s, id)
      assert.equal(
        forecast.reduce((a, b) => a + b, 0),
        100
      )
      assert.ok(forecast.every((n) => n >= 0))
      if (recipes[id].shop > level) continue
      const actual = forecast.map(() => 0)
      for (let i = 0; i < 100; i++) {
        const fresh = structuredClone(s),
          d = fresh.roster[0]
        let first = true
        const roll = () => {
          if (first) {
            first = false
            return (i + 0.5) / 100
          }
          return i % 2 ? high() : 0
        }
        assert.ok(smith(fresh, d, gearOrder(fresh, d, id), roll))
        const { quality: q, traits } = equipped(d, recipes[id].slot)
        actual[q]++
        assert.equal(traits.length, traitCounts[q])
        assert.equal(new Set(traits.map(([k]) => k)).size, traits.length)
        for (const [key, n] of traits) assert.equal(n, traitRange(key, q)[i % 2])
      }
      assert.deepEqual(actual, forecast)
    }
  }
  for (const [roll, q] of [
    [0, 0],
    [0.5, 1],
    [0.82, 2],
    [0.96, 3],
    [high(), 3],
  ]) {
    const s = newGame(),
      d = s.roster[0]
    assert.ok(smith(s, d, gearOrder(s, d, 'breeze'), () => roll))
    assert.equal(d.gear.weapon.quality, q)
  }
})

test('temper changes tier only. Reroll survives reopening without affecting power, then keep or replace exactly once', () => {
  const s = loaded(),
    d = s.roster[0],
    initial = strength(d)
  assert.ok(smith(s, d, gearOrder(s, d, 'frost'), high))
  const rolled = structuredClone(d.gear.weapon)
  assert.equal(rolled.quality, 4)
  const before = strength(d)
  const upgrade = gearOrder(s, d, 'frost', true)
  assert.ok(smith(s, d, upgrade))
  assert.equal(smith(s, d, upgrade), false)
  assert.deepEqual(equipped(d, 'weapon'), rolled)
  assert.equal(strength(d) - before, tierPower.weapon)
  assert.equal(gearOrder(s, d, 'breeze', true), null)
  const price = s.jade
  const order = gearOrder(s, d, 'phoenix')
  assert.equal(order.kind, 'reroll')
  assert.ok(smith(s, d, order, zero))
  assert.equal(s.jade, price - 140)
  assert.equal(smith(s, d, order), false)
  assert.equal(gearOrder(s, d, 'bronze').blocked, 'pending')
  assert.equal(forge(s, d), false)
  assert.equal(strength(d), before + tierPower.weapon)
  const copy = reload(s),
    other = copy.roster[0]
  assert.deepEqual(other.gear.pending, d.gear.pending)
  assert.equal(choosePiece(other, 1), false)
  assert.equal(choosePiece(other, false), true)
  assert.deepEqual(equipped(other, 'weapon'), rolled)
  assert.equal(choosePiece(other, true), false)
  assert.equal(choosePiece(d, true), true)
  assert.equal(d.weapon, 2)
  assert.equal(d.gear.weapon.recipe, 'phoenix')
  assert.equal(strength(d), initial + 2 * 26 + 24 + 5)
  assert.equal(gearBonus(d, 'xp'), 0)
  assert.equal(s.jade, copy.jade)
  assert.deepEqual(s, reload(s))
})

test('legacy items retain power and temper costs up to five; charm reroll keeps its tier, sword and bonuses', () => {
  const s = loaded(),
    d = s.roster[0]
  const baseline = partyPower(s, s.party)
  d.charm = 3
  d.weapon = 4
  assert.equal(partyPower(s, s.party), baseline + 3 * 58 + 4 * 26)
  assert.deepEqual(equipped(d, 'charm'), { recipe: 'bronze', quality: 0, traits: [] })
  assert.ok(forge(s, d))
  assert.equal(s.jade, 5000 - 375)
  assert.equal(forge(s, d), false)
  assert.ok(equip(s, d))
  assert.equal(s.ore, 92)
  assert.ok(equip(s, d))
  assert.equal(equip(s, d), false)
  assert.equal(d.charm, 5)
  assert.equal(gearBonus(d, 'power'), 0)
  assert.ok(smith(s, d, gearOrder(s, d, 'moon'), high))
  assert.ok(choosePiece(d, true))
  assert.equal(d.charm, 5)
  assert.equal(equipped(d, 'weapon').recipe, 'breeze')
  assert.equal(gearBonus(d, 'chance'), 10)
  assert.equal(gearBonus(d, 'power'), qualityPower[4])
  assert.equal(partyPower(s, s.party), baseline + 5 * 58 + 5 * 26 + 40)
  assert.deepEqual(s, reload(s))
})

test('both equipment slots feed the real monthly jobs, strength and breakthrough chance, not pending items', () => {
  const s = loaded(),
    d = s.roster[0]
  d.xp = 0
  d.rank = 9
  const before = structuredClone(d)
  d.weapon = 1
  d.charm = 1
  d.gear = {
    weapon: {
      recipe: 'frost',
      quality: 4,
      traits: [
        ['power', 25],
        ['xp', 5],
        ['herb', 5],
      ],
    },
    charm: {
      recipe: 'lotus',
      quality: 4,
      traits: [
        ['jade', 11],
        ['fame', 5],
        ['chance', 5],
      ],
    },
    pending: { recipe: 'moon', quality: 0, traits: [['chance', 1]] },
  }
  assert.deepEqual(s, reload(s))
  assert.equal(itemBonus(d.gear.weapon, 'power'), 65)
  assert.equal(strength(d) - strength(before), 26 + 58 + 80 + 25)
  assert.equal(chance(s, d) - chance(s, before), 5)
  // Frost adds 4, the trait adds 5 and the metal root makes sword practice grant 10.
  assert.equal(harvest(s, d).xp - harvest(s, before).xp, 19)
  for (const [job, key, delta] of [
    ['farm', 'herb', 11],
    ['trade', 'jade', 11],
    ['patrol', 'fame', 5],
  ]) {
    d.job = before.job = job
    assert.equal(harvest(s, d)[key] - harvest(s, before)[key], delta)
    assert.equal(monthly(s)[key] - monthly({ ...s, roster: [before, ...s.roster.slice(1)] })[key], delta)
  }
  d.pity = 4
  assert.equal(chance(s, d), 100)
})

test('reject unknown or incompatible pieces, grades, malformed rolls and impossible pending offers on import', () => {
  const s = loaded(),
    d = s.roster[0]
  assert.ok(smith(s, d, gearOrder(s, d, 'frost'), high))
  for (const patch of [
    { recipe: 'moon' },
    { recipe: 'constructor' },
    { quality: 5 },
    { quality: 2.5 },
    { traits: [] },
    {
      traits: [
        ['xp', 5],
        ['xp', 5],
        ['power', 25],
      ],
    },
    {
      traits: [
        ['power', 24],
        ['jade', 12],
        ['fame', 5],
      ],
    },
    {
      traits: [
        ['power', 30],
        ['jade', 12],
        ['fame', 5],
      ],
    },
    {
      traits: [
        ['unknown', 3],
        ['jade', 12],
        ['fame', 5],
      ],
    },
  ]) {
    const copy = structuredClone(s)
    Object.assign(copy.roster[0].gear.weapon, patch)
    assert.throws(() => reload(copy))
  }
  d.gear.pending = { recipe: 'lotus', quality: 0, traits: [['power', 5]] }
  assert.throws(() => reload(s))
  d.gear = null
  assert.throws(() => reload(s))
})

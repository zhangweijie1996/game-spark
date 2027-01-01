import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  learn,
  readSave,
  harvest,
  chance,
  strength,
  formationPower,
  partyPower,
  trial,
  expedition,
  intake,
} from '../src/game.js'
import {
  bookBonus,
  cycle,
  counters,
  feeds,
  gradeOf,
  leadWith,
  promotions,
  promoteManual,
  resonance,
  skills,
  trialBook,
  worldBook,
} from '../src/manuals.js'
import { firstTrialLesson } from '../src/tutorial.js'
import { tactics } from '../src/studio.js'
import { books } from '../src/copy.js'
const reload = (s) => readSave(JSON.stringify(s))
const allies = (s) => s.party.map((id) => s.roster.find((d) => d.id === id))
const teach = (s, keys) =>
  allies(s).forEach((d, i) => {
    const key = keys[i]
    if (key) {
      if (!d.books[key]) assert.ok(learn(s, d, key))
      assert.ok(leadWith(d, key))
    }
  })

test('old V4 and V1 saves keep levels without random powers, implicit leads or lost ranks', () => {
  for (const version of [1, 4]) {
    const s = newGame()
    s.version = version
    const d = s.roster[0]
    d.books.sword = 2
    d.books.growth = 1
    d.books.earth = 1
    d.weapon = 3
    if (version === 4) d.charm = 2
    const before = partyPower(s, s.party)
    for (const m of s.roster) {
      delete m.books.flame
      delete m.books.tide
      delete m.mainBook
      delete m.grades
    }
    const updated = reload(s),
      member = updated.roster[0]
    assert.equal(updated.version, 4)
    assert.equal(partyPower(updated, updated.party), before)
    assert.deepEqual(member.books, { sword: 2, growth: 1, earth: 1, flame: 0, tide: 0 })
    assert.equal(member.mainBook, null)
    assert.equal(gradeOf(member, 'sword'), 0)
    assert.deepEqual(updated, reload(updated))
  }
})

test('all five manuals use the library cap, price and grade thresholds; every level benefits from promotion', () => {
  assert.equal(skills.length, 5)
  for (const key of skills) {
    const s = newGame(),
      d = s.roster[0]
    s.jade = 10000
    s.fame = 1000
    assert.equal(promoteManual(s, d, key), false)
    assert.equal(leadWith(d, key), false)
    for (let n = 1; n <= 5; n++) {
      s.level.library = n
      const paid = s.jade
      assert.ok(learn(s, d, key))
      assert.equal(s.jade, paid - n * 60)
      assert.equal(learn(s, d, key), false)
      const cost = promotions[gradeOf(d, key)]
      const jade = s.jade,
        fame = s.fame
      if (n === cost.level) {
        assert.ok(promoteManual(s, d, key))
        assert.equal(s.jade, jade - cost.jade)
        assert.equal(s.fame, fame - cost.fame)
      }
      const before = structuredClone(s)
      assert.equal(promoteManual(s, d, key), false)
      assert.deepEqual(s, before)
    }
    assert.equal(gradeOf(d, key), 3)
    assert.equal(d.mainBook, null)
    assert.deepEqual(s, reload(s))
  }
  const s = newGame(),
    d = s.roster[0]
  assert.ok(learn(s, d, 'sword'))
  assert.equal(bookBonus(d, 'sword', 'power'), 36)
  for (const [jade, fame] of [
    [79, 10],
    [80, 9],
  ]) {
    s.jade = jade
    s.fame = fame
    assert.equal(promoteManual(s, d, 'sword'), false)
    assert.deepEqual([s.jade, s.fame], [jade, fame])
  }
  s.jade = 80
  s.fame = 10
  assert.ok(promoteManual(s, d, 'sword'))
  assert.equal(bookBonus(d, 'sword', 'power'), 42)
  assert.deepEqual([s.jade, s.fame], [0, 0])
})

test('switching the lead is free and preserves all training, job, position and chance bonuses', () => {
  const s = newGame(),
    d = s.roster[0]
  d.rank = 10
  d.xp = 0
  const base = structuredClone(d)
  for (const key of skills) assert.ok(learn(s, d, key))
  assert.equal(s.jade, 60)
  assert.equal(strength(d) - strength(base), 36 + 15 + 22)
  assert.equal(chance(s, d) - chance(s, base), 1)
  assert.equal(harvest(s, d).xp - harvest(s, base).xp, 6)
  assert.equal(bookBonus(d, 'earth', 'front'), 8)
  for (const [job, key, n] of [
    ['farm', 'herb', 2],
    ['trade', 'jade', 8],
    ['patrol', 'fame', 2],
  ]) {
    d.job = base.job = job
    assert.equal(harvest(s, d)[key] - harvest(s, base)[key], n)
    assert.equal(harvest(s, { ...d, job: 'train' })[key], 0)
  }
  const before = structuredClone(s),
    power = strength(d)
  for (const key of skills) {
    assert.equal(leadWith(d, key), true)
    assert.equal(leadWith(d, key), false)
    assert.equal(strength(d), power)
  }
  assert.equal(leadWith(d, null), true)
  assert.deepEqual(s, before)
})

test('five elements cover all directed pairs. Reverse or separated allies do not trigger a link', () => {
  const expected = {
    sword: ['tide', 'growth'],
    tide: ['growth', 'flame'],
    growth: ['flame', 'earth'],
    flame: ['earth', 'sword'],
    earth: ['sword', 'tide'],
  }
  for (const left of cycle) {
    assert.deepEqual([feeds(left), counters(left)], expected[left])
    for (const right of cycle) {
      const s = newGame()
      teach(s, [left, right, null])
      const state = resonance(allies(s), right)
      const [supports, beats] = expected[left]
      assert.deepEqual(state.links, [supports === right ? 16 : beats === right ? -10 : 0, 0])
      assert.deepEqual(state.duels, [beats === right ? 15 : expected[right][1] === left ? -15 : 0, 0, 0])
    }
  }
  const s = newGame()
  teach(s, ['sword', null, 'tide'])
  assert.equal(formationPower(s, s.party, null).bonus, 0)
})

test('both links and each duel add to the preview; promotion scales the effects, switching changes the outcome', () => {
  const s = newGame()
  assert.equal(partyPower(s, s.party), 435)
  teach(s, ['sword', 'tide', 'growth'])
  const info = formationPower(s, s.party)
  assert.equal(info.enemy, 'earth')
  assert.deepEqual(info.links, [16, 16])
  assert.deepEqual(info.duels, [0, -15, 15])
  assert.equal(info.base, 471)
  assert.equal(info.total, 503)
  assert.equal(firstTrialLesson(s).kind, 'fight')
  assert.equal(firstTrialLesson(s).power, info.total)
  assert.ok(promoteManual(s, allies(s)[0], 'sword'))
  const upgraded = formationPower(s, s.party)
  assert.deepEqual(upgraded.links, [20, 16])
  assert.equal(upgraded.total, 513)
  const result = trial(s)
  assert.deepEqual(result.formation, upgraded)
  assert.equal(result.power, 513)
  assert.equal(result.won, true)
  assert.equal(trial(s), undefined)
  assert.equal(s.stage, 1)
  assert.equal(result.formation.enemy, 'earth')
  assert.equal(formationPower(s, s.party).enemy, 'growth')

  const game = newGame(),
    hero = allies(game)[0]
  hero.rank++
  assert.ok(learn(game, hero, 'tide'))
  assert.ok(learn(game, hero, 'growth'))
  assert.ok(leadWith(hero, 'tide'))
  assert.equal(partyPower(game, game.party), 475)
  assert.equal(trial(reload(game)).won, false)
  assert.ok(leadWith(hero, 'growth'))
  assert.equal(partyPower(game, game.party), 505)
  assert.ok(trial(game).won)
})

test('the map uses its own opponent; preview, fight and saved encounter agree and no longer grant instant ore', () => {
  const s = newGame()
  s.stage = 3 // fire in trials, wood in the bamboo grove
  teach(s, ['sword', 'growth', 'flame'])
  const map = formationPower(s, s.party, worldBook(3))
  assert.notEqual(map.total, partyPower(s, s.party))
  assert.deepEqual(map.links, [-10, 16])
  assert.deepEqual(map.duels, [15, 0, 0])
  const fight = expedition(s, 3, false, () => 0)
  assert.equal(fight.power, map.total)
  assert.deepEqual(fight.formation, map)
  assert.equal(fight.won, true)
  assert.equal(s.ore, 0)
  assert.equal(expedition(s, 3), undefined)
  assert.deepEqual(s, reload(s))
  s.month++
  assert.equal(expedition(s, 5, true), undefined)
  assert.equal(s.ore, 0)
  const gathered = expedition(s, 3, true)
  assert.equal(gathered.formation, undefined)
  assert.deepEqual(gathered.reward, { herb: 36 })
  assert.equal(worldBook(6), null)
  assert.equal(trialBook(10), null)
})

test('all trial and map panels display the actual opponent, score and alternatives for the selected disciple', () => {
  const s = newGame()
  teach(s, ['sword', 'growth', 'tide'])
  const d = allies(s)[1]
  assert.ok(learn(s, d, 'flame'))
  for (let stage = 0; stage <= 10; stage++) {
    s.stage = stage
    for (const foe of [undefined, worldBook(stage)]) {
      const sheet = tactics(s, 1, foe)
      const info = formationPower(s, s.party, foe)
      assert.ok(sheet.includes('<strong>' + info.total + '</strong>'))
      if (info.enemy) assert.ok(sheet.includes(books[info.enemy][0]))
      const alt = structuredClone(s)
      leadWith(allies(alt)[1], 'flame')
      const option = sheet.split('data-act="lead:flame"')[1].split('</button>')[0]
      assert.ok(option.includes(String(partyPower(alt, alt.party, foe))))
    }
  }
})

test('reject impossible book saves, accept fully equipped thousand-member sects within the import budget', () => {
  for (const patch of [
    { mainBook: 'sword' },
    { mainBook: 'constructor' },
    { grades: null },
    { grades: { void: 2 } },
    { grades: { sword: 4 } },
    { grades: { sword: 2 }, books: { sword: 1 } },
    { grades: { sword: 1.5 } },
    { books: { tide: -1 } },
    { books: { flame: 6 } },
  ]) {
    const s = newGame(),
      d = s.roster[0]
    Object.assign(d, { ...patch, books: { ...d.books, ...patch.books } })
    assert.throws(() => reload(s))
  }
  const s = newGame()
  s.jade = 1000000
  s.level.hall = 10
  s.level.library = 5
  s.estates.forge = 5
  for (let i = 0; i < 10; i++) intake(s, 100)
  assert.equal(s.roster.length, 1000)
  for (const d of s.roster) {
    for (const key of skills) {
      d.books[key] = 5
      d.grades[key] = 3
    }
    d.mainBook = 'sword'
    d.weapon = 5
    d.charm = 5
    const traits = [
      ['power', 26],
      ['chance', 6],
      ['xp', 5],
    ]
    d.gear = {
      weapon: { recipe: 'phoenix', quality: 4, traits },
      charm: { recipe: 'moon', quality: 4, traits },
      pending: { recipe: 'frost', quality: 4, traits },
    }
  }
  assert.ok(Buffer.byteLength(JSON.stringify(s)) < 3000000)
  const restored = reload(s)
  assert.deepEqual(restored.roster[999], s.roster[999])
  assert.deepEqual(formationPower(restored, s.party), formationPower(s, s.party))
})

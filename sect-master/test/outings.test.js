import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  readSave,
  nextMonth,
  resolveEvent,
  retreat,
  monthly,
  harvest,
  intake,
  chance,
  strength,
  partyPower,
  expedition,
  trial,
  recruit,
} from '../src/game.js'
import { identity, estateKeys, canAscend, ageOf, lifespan } from '../src/lineage.js'
import { materials, emptyStock, rootOf, affinityOf, affinities, dutyOf } from '../src/roots.js'
import { haul, richSite, dispatch, recall, changeDuration, repeatCrew, outingPlan } from '../src/outings.js'
import { gearOrder, forms, formOf, formEffect, smith, choosePiece, recipes } from '../src/artifice.js'
import { defence, construction, battle } from '../src/jianghu.js'
import {
  rosterOptions,
  rosterResults,
  rosterSheet,
  mountainDuties,
  directoryContent,
  directoryPage,
} from '../src/roster.js'
import { mapEstates, estateSheet, workshopList } from '../src/estates.js'
import {
  candidates,
  crewMatches,
  journeySheet,
  travelOptions,
  stockRow,
  tripRecap,
  rootPanel,
  tripNotice,
  tripLink,
  retreatNotice,
} from '../src/journeys.js'
import { foundry, smithSheet } from '../src/studio.js'
import { firstTrialLesson } from '../src/tutorial.js'
import { journeyText as x, v4 as v, studio as u, item, tier } from '../src/copy.js'

const reload = (s) => readSave(JSON.stringify(s))
function pass(s) {
  const report = nextMonth(s, () => 0)
  if (s.pending !== null) assert.ok(resolveEvent(s, 1))
  return report
}
function rich() {
  const s = newGame()
  s.level.hall = 2
  s.estates.forge = 2
  s.jade = 30000
  for (const k of materials) s[k] = 24
  for (let i = 3; i <= 8; i++) assert.ok(recruit(s, i))
  return s
}
function make(s, d, recipe) {
  const request = gearOrder(s, d, recipe)
  assert.equal(request.blocked, '')
  assert.ok(smith(s, d, request, () => 0))
}

test('each original name and generated recruit keeps the original displayed root and an actionable affinity', () => {
  const named = ['metal', 'wood', 'fire', 'ice', 'earth', 'fire', 'wood', 'wind', 'thunder']
  const order = ['metal', 'wood', 'water', 'fire', 'earth', 'wind', 'ice', 'thunder']
  const seen = new Set()
  for (let id = 0; id < 240; id++) {
    const root = named[id] ?? order[Math.floor(((id * 48271) % 2147483647) / 7) % 8]
    assert.equal(rootOf(id), root)
    assert.equal(identity(id).profile[1], x.roots[root])
    const { material, form } = affinityOf(id)
    assert.ok(materials.includes(material))
    assert.equal(formEffect(id, form).value, forms[form].attuned)
    assert.equal(formEffect(id, form).matches, true)
    assert.ok(rootPanel({ id, weapon: 0 }).includes(item[material]))
    seen.add(root)
  }
  assert.deepEqual(seen, new Set(Object.keys(affinities)))
})

test('the tutorial counts only a single month away when estimating the first breakthrough', () => {
  const s = newGame()
  assert.equal(firstTrialLesson(s).months, 1)
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  assert.equal(firstTrialLesson(s).months, 2)
  pass(s)
  assert.equal(firstTrialLesson(s).months, 1)
})

test('dispatch replaces precisely one job, including patrol defence, and never pays up front', () => {
  const s = newGame()
  const [a, b, c] = s.roster
  const before = monthly(s)
  const defenceBefore = defence(s, 0)
  assert.equal(dispatch(s, { ...b }, 'ember'), false)
  assert.equal(dispatch(s, a, 'constructor'), false)
  assert.ok(dispatch(s, b, 'timber'))
  assert.ok(dispatch(s, c, 'ember'))
  assert.equal(dispatch(s, c, 'ember'), false)
  assert.equal(s.ember, 0)
  assert.equal(s.timber, 0)
  assert.equal(dutyOf(c), 'outing')
  assert.equal(harvest(s, b).herb, 0)
  assert.equal(harvest(s, c).fame, 0)
  assert.equal(monthly(s).herb, before.herb - 15)
  assert.equal(monthly(s).fame, 0)
  assert.equal(defence(s, 0), defenceBefore - 45)
  assert.deepEqual(mountainDuties(s.roster), [{ id: a.id, job: 'train' }])
  const options = rosterOptions('', 'outing')
  assert.deepEqual(rosterResults(s, a.id, options).list, [b, c])
  assert.equal(rosterResults(s, a.id, rosterOptions('', 'farm')).list.length, 0)
  assert.ok(rosterSheet(s, a.id, options).content.includes(x.current(item.ember, 3)))
  assert.equal(s.lastTrip, -1)
  assert.equal(s.lastTrial, -1)
  assert.ok(dispatch(s, c, 'ore'))
  assert.equal(outingPlan(s).stock.ember, 0)
  assert.ok(recall(s, c))
  assert.equal(recall(s, c), false)
  assert.equal(defence(s, 0), defenceBefore)
  assert.ok(recall(s, b))
  assert.deepEqual(monthly(s), before)
  assert.deepEqual(outingPlan(s).stock, emptyStock())
})

test('save, month-end, event block and next month cannot duplicate a delivery or repeat the assignment', () => {
  let s = newGame()
  for (const [i, k] of ['ore', 'timber', 'ember'].entries()) assert.ok(dispatch(s, s.roster[i], k))
  s = reload(s)
  assert.deepEqual(outingPlan(s).stock, { ...emptyStock(), ore: 4, timber: 3, ember: 3 })
  const { travelers, yieldAll } = nextMonth(s, () => 0)
  assert.deepEqual([s.ore, s.timber, s.ember], [4, 3, 3])
  assert.equal(yieldAll.ore, s.ore)
  assert.equal(travelers.length, 3)
  assert.ok(tripRecap({ travelers }).includes(identity(0).profile[0]))
  assert.deepEqual(s.roster.map(dutyOf), ['train', 'farm', 'patrol'])
  assert.equal(s.roster[0].xp, 53)
  assert.equal(monthly(s).herb, 19)
  assert.equal(nextMonth(s), undefined)
  assert.deepEqual(s, reload(s))
  assert.ok(resolveEvent(s, 1))
  assert.equal(richSite(s), 'ember')
  assert.deepEqual(outingPlan(s, true).stock, { ...emptyStock(), ore: 3, timber: 3, ember: 4 })
  pass(s)
  assert.deepEqual([s.ore, s.timber, s.ember], [4, 3, 3])
  assert.equal(repeatCrew(s), 0)
})

test('repeat is opt-in, preserves current orders, and re-evaluates monthly abundance with the current gear', () => {
  const s = rich()
  assert.ok(dispatch(s, s.roster[1], 'ember'))
  assert.ok(dispatch(s, s.roster[2], 'ember'))
  pass(s)
  assert.ok(dispatch(s, s.roster[3], 'ore'))
  assert.equal(repeatCrew(s), 0)
  assert.equal(s.roster[3].trip, 'ore')
  assert.ok(recall(s, s.roster[3]))
  make(s, s.roster[1], 'elm')
  const forecast = outingPlan(s, true)
  assert.equal(forecast.stock.ember, 9)
  assert.ok(journeySheet(s, travelOptions(s)).content.includes(x.repeat))
  assert.equal(repeatCrew(s), 2)
  assert.equal(repeatCrew(s), 0)
  assert.deepEqual(outingPlan(s), forecast)
  const before = s.ember
  pass(s)
  assert.equal(s.ember - before, 9)
})

test('all five destinations rotate, retire safely and pay once even in a long retreat', () => {
  const s = newGame()
  for (let i = 0; i < 10; i++) {
    const rich = richSite(s)
    assert.equal(rich, materials[i % 5])
    const member = s.roster[0]
    const before = s[rich]
    assert.ok(dispatch(s, member, rich))
    const prediction = haul(s, member)
    assert.equal(prediction.rich, 1)
    assert.equal(prediction.root, Number(rich === 'ore'))
    pass(s)
    assert.equal(s[rich] - before, prediction.total)
  }
  // Keep the full year peaceful; a last-month warning normally ends this after one turn.
  for (const faction of s.factions) faction.trust = 0
  const before = s.ore
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  const report = retreat(s, 12)
  assert.equal(report.elapsed, 12)
  assert.equal(s.ore - before, 4)
  assert.equal(report.stock.ore, 4)
  assert.equal(report.travelers.length, 1)
  assert.equal(repeatCrew(s), 0)
  const t = newGame()
  const old = t.roster[0]
  t.month = (lifespan(old) - ageOf(t, old)) * 12 - 1
  t.founderUntil = 1000
  t.roster[1].since = t.roster[2].since = t.month
  assert.ok(dispatch(t, old, 'ember'))
  pass(t)
  assert.equal(t.roster.includes(old), false)
  assert.ok(t.ember >= 2)
  assert.equal(repeatCrew(t), 0)
  assert.deepEqual(t, reload(t))
})

test('when an invasion interrupts retreat after one month, the returning party is still available to repeat', () => {
  const s = newGame()
  s.month = 10
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  const result = retreat(s, 12)
  assert.equal(result.elapsed, 1)
  assert.equal(s.ore, 4)
  assert.ok(s.assault !== null)
  assert.equal(s.roster[0].trip, undefined)
  assert.equal(repeatCrew(s), 1)
  assert.equal(s.ore, 4)
})

test('same-route companions bond, a worker left at home does not; flying off requires coming back first', () => {
  const s = newGame()
  const [a, b] = s.roster
  a.peer = b.id
  b.peer = a.id
  a.job = b.job
  assert.ok(dispatch(s, a, 'iceJade'))
  pass(s)
  assert.equal(a.affinity, 0)
  assert.ok(dispatch(s, a, 'ore'))
  assert.ok(dispatch(s, b, 'ore'))
  pass(s)
  assert.equal(a.affinity, 3)
  a.rank = 29
  s.stage = 10
  assert.ok(dispatch(s, a, 'ore'))
  assert.equal(canAscend(s, a), false)
  assert.ok(recall(s, a))
  assert.equal(canAscend(s, a), true)
})

test('travel and battles have independent limits and give no free materials', () => {
  const s = newGame()
  assert.ok(dispatch(s, s.roster[0], 'ore'))
  assert.equal(expedition(s, 5, true), undefined)
  assert.equal(s.lastTrip, -1)
  assert.ok(expedition(s, 3).won)
  assert.ok(trial(s))
  for (const k of materials) assert.equal(s[k], 0)
  pass(s)
  assert.equal(s.ore, 4)
  assert.ok(battle(s, 0, 9000).won)
  assert.equal(s.ore, 4)
})

test('a form changes its own calculation, including matched and unmatched weapons', () => {
  for (const [id, blade, form, stat, expected] of [
    [0, 'breeze', 'sword', 'practice', 10],
    [2, 'breeze', 'sword', 'practice', 6],
    [2, 'blaze', 'saber', 'power', 40],
    [0, 'blaze', 'saber', 'power', 24],
    [4, 'pike', 'spear', 'vanguard', 80],
    [0, 'pike', 'spear', 'vanguard', 50],
    [1, 'elm', 'bow', 'gather', 2],
    [2, 'elm', 'bow', 'gather', 1],
    [0, 'ripple', 'fan', 'chance', 5],
  ]) {
    const s = rich(),
      d = s.roster[id]
    d.job = 'train'
    d.rank = 6
    d.xp = 0
    const group = [id, 6, 7],
      rear = [7, 6, id]
    const xp = harvest(s, d).xp,
      rate = chance(s, d),
      power = strength(d)
    const front = partyPower(s, group),
      back = partyPower(s, rear),
      yieldBefore = haul(s, d, 'ore').total
    make(s, d, blade)
    assert.equal(formOf(d), form)
    assert.equal(formEffect(id, form).value, expected)
    const base = 26 + 5 + (stat === 'power' ? expected : 0)
    assert.equal(strength(d) - power, base)
    assert.equal(partyPower(s, rear) - back, base)
    assert.equal(partyPower(s, group) - front, base + (stat === 'vanguard' ? expected : 0))
    assert.equal(harvest(s, d).xp - xp, stat === 'practice' ? expected : 0)
    assert.equal(chance(s, d) - rate, stat === 'chance' ? expected : 0)
    assert.equal(haul(s, d, 'ore').total - yieldBefore, stat === 'gather' ? expected : 0)
    assert.deepEqual(s, reload(s))
  }
  const water = Array.from({ length: 150 }, (_, i) => i + 9).find((i) => rootOf(i) === 'water')
  const s = rich()
  s.nextId = water
  assert.ok(recruit(s, water))
  const d = s.roster.at(-1)
  d.rank = 8
  const base = chance(s, d)
  make(s, d, 'ripple')
  assert.equal(chance(s, d), base + 8)
  d.pity = 4
  assert.equal(chance(s, d), 100)
})

test('every weapon has distinct art, all three patterns are visible, no other form leaks into its list', () => {
  const s = rich(),
    d = s.roster[0]
  const visuals = new Set()
  for (const form of Object.keys(forms)) {
    const html = foundry(s, d, 'weapon', form)
    assert.equal((html.match(/class="recipe"/g) ?? []).length, 3)
    for (const [id, r] of Object.entries(recipes)) {
      assert.equal(html.includes('data-act="recipe:' + id + '"'), r.form === form)
      if (r.form !== form) continue
      const preview = smithSheet(s, d, gearOrder(s, d, id))
      visuals.add(preview.match(/<span class="artifact[^>]+>/)[0])
      assert.ok(preview.includes(u.recipes[id]))
      assert.ok(preview.includes(x.forms[form]))
      assert.ok(!preview.includes('undefined'))
    }
  }
  assert.equal(visuals.size, 15)
})

test('a crafting shortage links directly to the correct material and stale payment is rejected', () => {
  const s = rich(),
    d = s.roster[2]
  const order = gearOrder(s, d, 'sunset')
  s.stardust = 1
  const total = s.jade
  assert.equal(smith(s, d, order), false)
  assert.equal(s.jade, total)
  assert.equal(d.weapon, 0)
  assert.ok(smithSheet(s, d, gearOrder(s, d, 'sunset')).includes('outings:stardust'))
  assert.ok(dispatch(s, d, 'stardust'))
  assert.equal(gearOrder(s, d, 'sunset').blocked, 'cost')
  pass(s)
  assert.equal(gearOrder(s, d, 'sunset').blocked, '')
  make(s, d, 'sunset')
})

test('cross-form reroll keeps tier and the old bonuses until selection, then re-prices a live dispatch', () => {
  let s = rich(),
    d = s.roster[1]
  make(s, d, 'blaze')
  assert.ok(smith(s, d, gearOrder(s, d, 'blaze', true)))
  const power = strength(d)
  assert.ok(dispatch(s, d, 'timber'))
  const before = haul(s, d).total
  make(s, d, 'elm')
  assert.equal(strength(d), power)
  assert.equal(haul(s, d).total, before)
  s = reload(s)
  d = s.roster[1]
  assert.ok(choosePiece(d, true))
  assert.equal(strength(d), power - 24)
  assert.equal(d.weapon, 2)
  assert.equal(haul(s, d).total, before + 2)
  assert.ok(stockRow(s).includes('+' + (before + 2)))
  const old = s.timber
  pass(s)
  assert.equal(s.timber - old, before + 2)
})

test('old iron, old swords and built estates survive migration, malformed inventory and trips fail closed', () => {
  const legacy = newGame()
  legacy.ore = 73
  legacy.roster[0].weapon = 2
  delete legacy.timber
  delete legacy.stardust
  delete legacy.iceJade
  delete legacy.ember
  const s = reload(legacy)
  assert.equal(s.ore, 73)
  assert.equal(s.iceJade, 0)
  assert.equal(formOf(s.roster[0]), 'sword')
  assert.equal(mapEstates(s, undefined, true), '')
  for (const k of materials)
    for (const bad of [-1, 1.2, '5', null, 1e11]) {
      assert.throws(() => reload({ ...s, [k]: bad }))
    }
  for (const k of ['trip', 'lastSite'])
    for (const bad of ['', 'jade', '__proto__', 1, [], {}, null]) {
      const badSave = structuredClone(s)
      badSave.month = 2
      badSave.roster[0][k] = bad
      assert.throws(() => reload(badSave))
    }
  s.jade = 50000
  for (const key of estateKeys) {
    assert.ok(construction(s, key))
    assert.ok(construction(s, key))
    const map = mapEstates(reload(s))
    assert.equal(map.split('estateView:' + key + '"').length, 2)
    assert.ok(map.includes(v.estate[key][0] + ' ' + tier(2)))
    const html = estateSheet(s, s.roster[0], key)
    assert.ok(html.includes('locate:' + key))
    assert.ok(!html.includes('undefined'))
  }
  assert.equal((mapEstates(s).match(/class="estate-pin"/g) ?? []).length, 6)
})

test('a new sect can preview all six plots without paying, hide only plots and reveal a built landmark', () => {
  const s = newGame()
  const before = structuredClone(s)
  const map = mapEstates(s)
  assert.equal((map.match(/estate-pin planned/g) ?? []).length, 6)
  for (const k of estateKeys) {
    assert.ok(map.includes(v.estate[k][0] + ' ' + x.planned))
    const preview = estateSheet(s, s.roster[0], k)
    assert.ok(preview.includes(x.price(180)))
    assert.ok(preview.includes(x.rest(180)))
    assert.ok(preview.includes(x.confirmBuild))
    assert.ok(!preview.includes('undefined'))
  }
  assert.ok(workshopList(s).includes(x.hidePlots))
  assert.ok(workshopList(s, true).includes(x.showPlots))
  assert.deepEqual(s, before)
  assert.ok(construction(s, 'cave'))
  assert.equal(s.jade, 180)
  assert.equal((mapEstates(s).match(/estate-pin planned/g) ?? []).length, 5)
  const built = mapEstates(reload(s), undefined, true)
  assert.equal((built.match(/class="estate-pin"/g) ?? []).length, 1)
  assert.ok(built.includes(v.estate.cave[0] + ' ' + tier(1)))
  s.jade = 100
  assert.ok(estateSheet(s, s.roster[0], 'forge').includes(x.short(80)))
  assert.equal(construction(s, 'forge'), false)
  assert.equal(s.jade, 100)
})

test('a thousand disciples can be paged, searched and filtered; preview, shipment totals and saved stock agree', () => {
  const s = newGame()
  s.level.hall = 10
  s.jade = 200000
  for (let i = 0; i < 10; i++) intake(s, 100)
  const view = travelOptions(s, 'timber')
  const focus = s.roster.at(-1)
  assert.equal(candidates(s, { ...view, focus: focus.id }).rows[0].d.id, focus.id)
  assert.equal(candidates(s, { ...view, page: 200 }).page, 124)
  assert.ok(candidates(s, { ...view, query: identity(focus.id).profile[0] }).rows.some((r) => r.d === focus))
  assert.ok(!journeySheet(s, { ...view, query: '"><img>' }).content.includes('"><img>'))
  for (const [i, d] of s.roster.entries()) assert.ok(dispatch(s, d, materials[i % 5]))
  assert.equal(candidates(s, { ...view, away: true }).pages, 125)
  assert.equal((journeySheet(s, view).content.match(/class="crew-member/g) ?? []).length, 8)
  assert.deepEqual(mountainDuties(s.roster), [])
  const plan = outingPlan(s)
  const saved = reload(s)
  const report = pass(saved)
  assert.deepEqual(report.travelers, plan.travelers)
  for (const k of materials) assert.equal(saved[k], plan.stock[k])
  assert.deepEqual(saved, reload(saved))
  assert.equal(repeatCrew(saved), 1000)
})

test('a standing order survives saves, pays only at month-end, and keeps the home job paused', () => {
  let s = newGame()
  const defenceAtHome = defence(s, 0)
  assert.equal(dispatch(s, s.roster[2], 'ember', true), true)
  assert.equal(dispatch(s, s.roster[2], 'ember', true), false)
  assert.equal(s.ember, 0)
  for (const expected of [3, 4, 3, 3, 3, 3, 4]) {
    const before = s.ember
    s = reload(s)
    const d = s.roster[2]
    assert.equal(d.job, 'patrol')
    assert.equal(dutyOf(d), 'outing')
    assert.equal(monthly(s).fame, 0)
    assert.equal(defence(s, 0), defenceAtHome - 45)
    assert.equal(outingPlan(s).stock.ember, expected)
    const report = nextMonth(s)
    assert.equal(report.continuing, 1)
    assert.equal(report.travelers.length, 1)
    assert.equal(report.yieldAll.ember, expected)
    assert.equal(d.trip, 'ember')
    assert.equal(d.monthlyTrip, true)
    assert.equal(d.lastSite, undefined)
    assert.equal(repeatCrew(s, true), 0)
    if (s.pending !== null) {
      const pending = reload(s)
      assert.equal(nextMonth(pending), undefined)
      assert.equal(retreat(pending, 12), undefined)
      assert.deepEqual(pending, s)
      assert.ok(resolveEvent(s, 1))
    }
    assert.equal(s.ember, before + expected)
  }
  const total = s.ember
  assert.ok(recall(s, s.roster[2]))
  assert.equal(defence(s, 0), defenceAtHome)
  assert.equal(s.roster[2].monthlyTrip, undefined)
  assert.equal(repeatCrew(s), 0)
  assert.equal(pass(s).travelers.length, 0)
  assert.equal(s.ember, total)
})

test('switching from temporary to standing and back changes neither route nor this month’s payout', () => {
  const s = newGame()
  const [a, b] = s.roster
  assert.ok(dispatch(s, a, 'ore'))
  assert.equal(firstTrialLesson(s).months, 2)
  assert.equal(changeDuration(s, [a, a, b, { ...a }], true), 1)
  assert.equal(changeDuration(s, [a], true), 0)
  assert.equal(b.trip, undefined)
  assert.equal(firstTrialLesson(s).months, 4)
  assert.equal(pass(s).yieldAll.ore, 4)
  assert.equal(firstTrialLesson(s).months, 3)
  assert.ok(dispatch(s, a, 'timber'))
  assert.equal(a.monthlyTrip, true)
  assert.equal(outingPlan(s).stock.ore, 0)
  assert.equal(changeDuration(s, [a], false), 1)
  assert.equal(dutyOf(a), 'outing')
  assert.equal(firstTrialLesson(s).months, 2)
  const receipt = pass(s)
  assert.equal(receipt.continuing, 0)
  assert.equal(receipt.yieldAll.timber, 2)
  assert.equal(a.job, 'train')
  assert.equal(dutyOf(a), 'train')
  assert.equal(a.lastSite, 'timber')
  assert.equal(a.monthlyTrip, undefined)
  assert.equal(pass(s).travelers.length, 0)
})

test('last month’s single trips can be repeated once or kept without overwriting ongoing work', () => {
  const s = newGame()
  const [a, b, c] = s.roster
  assert.ok(dispatch(s, a, 'ore', true))
  assert.ok(dispatch(s, b, 'timber'))
  assert.ok(dispatch(s, c, 'ember'))
  pass(s)
  assert.ok(journeySheet(s, travelOptions(s)).content.includes(x.keepCrew))
  assert.deepEqual(
    outingPlan(s, true).travelers.map((t) => t.id),
    [b.id, c.id]
  )
  assert.equal(repeatCrew(s), 2)
  assert.equal(repeatCrew(s, true), 0)
  assert.equal(a.trip, 'ore')
  assert.equal(a.monthlyTrip, true)
  pass(s)
  assert.equal(repeatCrew(s, true), 2)
  assert.equal(repeatCrew(s, true), 0)
  assert.deepEqual(
    s.roster.map((d) => d.trip),
    ['ore', 'timber', 'ember']
  )
  assert.ok(s.roster.every((d) => d.monthlyTrip && !d.lastSite))
  assert.equal(pass(s).continuing, 3)
  assert.ok(recall(s, b))
  assert.equal(repeatCrew(s), 0)
  assert.deepEqual(reload(s), s)
})

test('recurring deliveries in a retreat equal monthly play and report a single total per worker', () => {
  for (const months of [12, 60]) {
    const s = rich()
    for (const f of s.factions) f.trust = 0
    for (const [i, k] of materials.entries()) assert.ok(dispatch(s, s.roster[i], k, true))
    assert.ok(dispatch(s, s.roster[5], 'ore'))
    make(s, s.roster[1], 'elm')
    s.secret = 2
    const opening = Object.fromEntries(materials.map((k) => [k, s[k]]))
    const manual = structuredClone(s)
    const receipts = new Map()
    for (let month = 0; month < months; month++) {
      const r = pass(manual)
      for (const t of r.travelers) receipts.set(t.id, (receipts.get(t.id) ?? 0) + t.total)
    }
    const report = retreat(s, months)
    assert.equal(report.elapsed, months)
    assert.equal(report.continuing, 5)
    assert.equal(report.travelers.length, 6)
    assert.deepEqual(new Map(report.travelers.map((t) => [t.id, t.total])), receipts)
    for (const k of materials) {
      assert.equal(s[k], manual[k])
      assert.equal(report.stock[k], s[k] - opening[k])
    }
    assert.equal(outingPlan(s, true).travelers.length, 0)
    assert.ok(tripRecap(report).includes(item.ore + ' +' + report.stock.ore))
    assert.ok(tripRecap(report).includes(x.backHome(6, 5)))
  }
})

test('interrupted retreats report actual shipments, and an aged-out disciple has no successor assignment', () => {
  const s = newGame()
  s.month = 10
  assert.ok(dispatch(s, s.roster[0], 'ore', true))
  const short = retreat(s, 60)
  assert.equal(short.elapsed, 1)
  assert.equal(short.continuing, 1)
  assert.equal(short.stock.ore, 4)
  assert.equal(retreat(s, 12), undefined)
  assert.equal(s.ore, 4)
  const t = newGame(),
    old = t.roster[0]
  for (const f of t.factions) f.trust = 0
  t.month = (lifespan(old) - ageOf(t, old)) * 12 - 2
  t.founderUntil = 1000
  t.roster[1].since = t.roster[2].since = t.month
  assert.ok(dispatch(t, old, 'ember', true))
  const result = retreat(t, 12)
  assert.equal(result.elapsed, 2)
  assert.equal(result.travelers.length, 1)
  assert.equal(result.stock.ember, t.ember)
  assert.equal(result.continuing, 0)
  assert.ok(!t.roster.includes(old))
  assert.equal(pass(t).travelers.length, 0)
  assert.deepEqual(reload(t), t)
})

test('a change of gear updates the next recurring shipment, not previously collected stock', () => {
  const s = rich(),
    d = s.roster[1]
  assert.ok(dispatch(s, d, 'timber', true))
  assert.equal(pass(s).yieldAll.timber, 3)
  const before = s.timber
  make(s, d, 'elm')
  assert.equal(s.timber, before - 2)
  assert.equal(pass(s).yieldAll.timber, 5)
  assert.equal(pass(s).yieldAll.timber, 6)
  assert.equal(d.trip, 'timber')
})

test('old trips stay single by default; orphaned or malformed recurring flags are rejected', () => {
  const s = newGame()
  s.roster[0].trip = 'ore'
  const old = reload(s)
  assert.equal(pass(old).continuing, 0)
  assert.equal(pass(old).travelers.length, 0)
  assert.equal(dispatch(s, s.roster[1], 'timber', 'yes'), false)
  assert.equal(changeDuration(s, s.roster, 'yes'), 0)
  for (const bad of [null, 0, 1, 'true', {}, []]) {
    const altered = structuredClone(s)
    altered.roster[0].monthlyTrip = bad
    assert.throws(() => reload(altered))
  }
  s.roster[1].monthlyTrip = true
  assert.throws(() => reload(s))
  delete s.roster[1].monthlyTrip
  s.month = 1
  s.roster[0].monthlyTrip = true
  s.roster[0].lastSite = 'timber'
  assert.throws(() => reload(s))
})

test('the same assignment appears on the profile, directory, roster, dispatch and retreat views', () => {
  const s = newGame(),
    d = s.roster[2]
  const view = travelOptions(s, 'ember')
  const before = journeySheet(s, view).content
  assert.ok(before.includes(x.dispatchMonthly) && before.includes(x.dispatch))
  assert.ok(dispatch(s, d, 'ember', true))
  const job = journeySheet(s, view).content
  assert.ok(job.includes(x.totalMonthly(1)) && job.includes(x.finishMonth))
  assert.ok(tripNotice(s, d).includes(x.finishMonth))
  assert.ok(tripNotice(s, d).includes(x.recall))
  assert.ok(tripLink(s).includes(x.forecast(1, item.ore, 1)))
  assert.ok(retreatNotice(s).includes(x.retreatHint(1, 0)))
  assert.ok(directoryContent(directoryPage(s.roster, 0)).includes(x.toSite(item.ember, true)))
  assert.ok(rosterSheet(s, d.id, rosterOptions('', 'outing')).content.includes(x.current(item.ember, 3, true)))
  const redirected = journeySheet(s, { ...view, material: 'ore' }).content
  assert.ok(redirected.includes(x.redirect(item.ore)))
  assert.ok(redirected.includes(x.currentRoute(item.ember, 3)))
  assert.ok(redirected.includes(x.redirectYield(haul(s, d, 'ore').total)))
  assert.equal(d.trip, 'ember')
})

test('bulk duration changes follow search across every page, not just the eight visible disciples', () => {
  const s = newGame()
  s.level.hall = 10
  s.jade = 2000000
  for (let i = 0; i < 10; i++) intake(s, 100)
  for (const f of s.factions) f.trust = 0
  for (const [i, d] of s.roster.entries()) assert.ok(dispatch(s, d, materials[i % 5]))
  const view = { ...travelOptions(s), away: true, page: 7 }
  const before = outingPlan(s).stock
  assert.equal(candidates(s, view).rows.length, 8)
  assert.ok(journeySheet(s, { ...view, batch: 'monthly' }).content.includes(x.confirmMonthly(1000)))
  assert.equal(changeDuration(s, crewMatches(s, view), true), 1000)
  assert.deepEqual(outingPlan(s).stock, before)
  const monthly = { ...view, monthlyOnly: true }
  const subset = crewMatches(s, { ...monthly, query: identity(2).profile[0] })
  assert.ok(subset.length >= 1 && subset.length < 1000)
  assert.equal(changeDuration(s, subset, false), subset.length)
  assert.equal(crewMatches(s, monthly).length, 1000 - subset.length)
  assert.equal(changeDuration(s, subset, true), subset.length)
  const full = reload(s)
  const report = retreat(full, 60)
  assert.equal(report.elapsed, 60)
  assert.equal(report.continuing, 1000)
  assert.equal(report.travelers.length, 1000)
  assert.equal(
    report.travelers.reduce((n, t) => n + t.total, 0),
    materials.reduce((n, k) => n + full[k], 0)
  )
  assert.ok(JSON.stringify(full).length < 3000000)
  assert.deepEqual(reload(full), full)
})

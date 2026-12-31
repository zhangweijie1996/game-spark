import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,
  readSave,
  recruit,
  recruitCost,
  intake,
  gateNotables,
  gateVisitors,
  refreshVisitors,
  nextMonth,
  resolveEvent,
  retreat,
  need,
  canAdvance,
  maxRank,
  chance,
  brewCost,
  planBreakthroughs,
  performBreakthroughs,
} from '../src/game.js'
import { identity, nameOf, retire } from '../src/lineage.js'
import { rosterOptions, rosterResults, rosterSheet, breakthroughSheet } from '../src/roster.js'

const reload = (s) => readSave(JSON.stringify(s))
const ids = (list) => list.map((d) => d.id)
function founders() {
  const s = newGame()
  s.level.hall = 3
  s.nextId = 400
  s.jade = 10000
  for (let id = 3; id < 9; id++) assert.ok(recruit(s, id))
  return s
}
function fill(d, rank = 0) {
  d.rank = rank
  d.xp = need(d)
  return d
}

test('after all nine named members join, four new wandering applicants arrive each month without a hire', () => {
  let s = founders()
  delete s.gateWaiting
  s = reload(s)
  assert.deepEqual(gateNotables(s), [])
  assert.equal(gateVisitors(s)[0], 400)
  const seen = new Set()
  for (let month = 0; month < 24; month++) {
    const group = gateVisitors(s)
    assert.equal(group.length, 4)
    const profiles = group.map(identity)
    assert.equal(new Set(profiles.map((p) => p.profile[1])).size, 4)
    assert.equal(new Set(profiles.map((p) => p.stats[3])).size, 4)
    assert.equal(new Set(profiles.map((p) => p.portrait)).size, 4)
    assert.deepEqual(gateVisitors(reload(s)), group)
    for (const id of group) {
      assert.equal(recruitCost(id), 25)
      assert.ok(!seen.has(nameOf(id)))
      seen.add(nameOf(id))
    }
    nextMonth(s)
    if (s.pending !== null) {
      const stable = gateVisitors(s)
      assert.equal(nextMonth(s), undefined)
      assert.deepEqual(gateVisitors(s), stable)
      resolveEvent(s, 1)
    }
    assert.equal(s.roster.length, 9)
    assert.equal(recruit(s, group[0]), false)
  }
  assert.equal(seen.size, 96)
})

test('refresh is free, leaves named candidates alone and persists without consuming a month', () => {
  const s = newGame()
  const before = gateVisitors(s),
    names = gateNotables(s)
  const snapshot = structuredClone(s)
  refreshVisitors(s)
  assert.deepEqual(s, { ...snapshot, nextId: gateVisitors(s)[0] })
  assert.deepEqual(gateNotables(s), names)
  assert.ok(gateVisitors(s).every((id) => !before.includes(id)))
  assert.deepEqual(reload(s), s)
  assert.ok(recruit(s, names[0]))
  assert.ok(!gateNotables(s).includes(names[0]))
  retire(s, [s.roster.at(-1)], 'old')
  for (let i = 0; i < 6; i++) {
    assert.ok(!gateNotables(s).includes(names[0]))
    nextMonth(s)
    if (s.pending !== null) resolveEvent(s, 1)
  }
})

test('picking any visitor only replaces that newcomer, even after save, reload and batch intake', () => {
  for (const index of [0, 1, 2, 3]) {
    let s = founders()
    const applicants = gateVisitors(s)
    const choice = applicants[index]
    const other = applicants.filter((id) => id !== choice)
    const budget = s.jade
    assert.equal(recruit(s, choice), true)
    s = reload(s)
    assert.equal(s.jade, budget - 25)
    assert.equal(s.roster.at(-1).job, identity(choice).stats[3])
    assert.equal(s.roster.at(-1).id, choice)
    assert.equal(recruit(s, choice), false)
    const replaced = gateVisitors(s)
    assert.deepEqual(replaced.slice(0, 3), other)
    assert.ok(!applicants.includes(replaced[3]))
    assert.equal(intake(s, 5), 5)
    assert.deepEqual(ids(s.roster.slice(-5, -1)), replaced)
    assert.ok(gateVisitors(s).every((id) => !ids(s.roster).includes(id)))
    assert.equal(s.jade, budget - 150)
    assert.deepEqual(reload(s), s)
  }
})

test('out-of-order hires and refreshes never give back an admitted guest, or spend past the cap', () => {
  const s = founders()
  const [first, second, third, last] = gateVisitors(s)
  for (const position of [3, 3, 1]) assert.ok(recruit(s, gateVisitors(s)[position]))
  const skipped = gateVisitors(s)
  assert.deepEqual(skipped.slice(0, 2), [first, third])
  assert.ok(!skipped.includes(second))
  refreshVisitors(s)
  assert.ok(gateVisitors(s).every((id) => !skipped.includes(id)))
  assert.equal(recruit(s, skipped[0]), false)
  s.jade = 49
  assert.equal(intake(s, 100), 1)
  assert.equal(s.jade, 24)
  const saved = structuredClone(s)
  for (const id of [...gateVisitors(s), last, -1, 0.5]) assert.equal(recruit(s, id), false)
  assert.deepEqual(s, saved)
  s.jade = 1e5
  assert.equal(intake(s, 20), 17)
  const full = structuredClone(s)
  assert.equal(recruit(s, gateVisitors(s)[2]), false)
  assert.deepEqual(s, full)
  assert.deepEqual(reload(s), s)
})

test('invalid waiting lists cannot smuggle current, retired, repeated or unallocated disciples into a save', () => {
  const s = founders()
  const [a, b, c, last] = gateVisitors(s)
  assert.ok(recruit(s, last))
  assert.deepEqual(s.gateWaiting, [a, b, c])
  const retired = s.roster.at(-1)
  assert.throws(() => reload({ ...s, gateWaiting: [last] }))
  retire(s, [retired], 'old')
  for (const gateWaiting of [null, '', [0], [last], [s.nextId], [a, a], [b, a], [a - 1, a, b, c], [a + 0.5]]) {
    assert.throws(() => reload({ ...s, gateWaiting }))
  }
  assert.deepEqual(reload(s), s)
})

test('a preview never spends and a confirmed batch pays only for the necessary guaranteed advances', () => {
  const s = newGame()
  const [a, b, c] = s.roster
  fill(a)
  fill(b)
  fill(c, 6)
  b.pity = 1
  assert.equal(chance(s, b), 100)
  s.pill = 3
  s.herb = 60
  const before = structuredClone(s)
  const quote = planBreakthroughs(s, s.roster, true)
  assert.deepEqual(quote, {
    ready: 3,
    pills: 3,
    brewed: 3,
    herbs: 60,
    missing: 0,
    steps: [
      { id: a.id, rank: 0, steady: true },
      { id: b.id, rank: 0, steady: false },
      { id: c.id, rank: 6, steady: true },
    ],
  })
  const plain = planBreakthroughs(s, s.roster, false)
  assert.equal(plain.steps.length, 2)
  assert.equal(plain.herbs, 0)
  assert.equal(plain.missing, 3)
  assert.deepEqual(s, before)
  assert.deepEqual(performBreakthroughs(s, s.roster, true, quote), quote)
  assert.equal(s.pill, 0)
  assert.equal(s.herb, 0)
  assert.equal(s.fame, before.fame + 30)
  assert.deepEqual(
    s.roster.map((d) => d.rank),
    [1, 1, 7]
  )
  assert.ok(s.roster.every((d) => d.xp === 0 && d.pity === 0 && d.trace.length === 1))
  const after = structuredClone(s)
  assert.equal(performBreakthroughs(s, s.roster, true, quote), null)
  assert.deepEqual(reload(s), after)
})

test('skip unaffordable ranks, incomplete and capped members, foreign records and duplicates', () => {
  const s = founders()
  const [a, b, c, cap, still] = s.roster
  fill(a, 24)
  fill(b)
  fill(c)
  fill(cap, maxRank)
  s.pill = 1
  s.herb = brewCost(s) + 2
  const group = [a, cap, still, { ...c }, b, b, c]
  const quote = planBreakthroughs(s, group, true)
  assert.deepEqual(ids(quote.steps), [b.id])
  assert.equal(quote.ready, 3)
  assert.equal(quote.missing, 8)
  assert.equal(quote.brewed, 1)
  assert.equal(performBreakthroughs(s, group, true, quote).steps.length, 1)
  assert.equal(s.pill, 0)
  assert.equal(s.herb, 2)
  assert.equal(b.rank, 1)
  assert.equal(cap.rank, maxRank)
  assert.ok(canAdvance(a) && canAdvance(c))
  const frozen = structuredClone(s)
  assert.equal(performBreakthroughs(s, s.roster, true).steps.length, 0)
  assert.deepEqual(s, frozen)
})

test('a different price, a swapped member or lost supplies invalidate confirmation before charging', () => {
  const s = newGame()
  const [a, b] = s.roster
  fill(a)
  fill(b)
  const quote = planBreakthroughs(s, s.roster, true)
  const before = structuredClone(s)
  assert.equal(performBreakthroughs(s, [b, a], true, quote), null)
  assert.deepEqual(s, before)
  s.level.furnace++
  assert.equal(performBreakthroughs(s, s.roster, true, quote), null)
  s.level.furnace--
  s.herb = 0
  assert.equal(performBreakthroughs(s, s.roster, true, quote), null)
  assert.deepEqual(s, { ...before, herb: 0 })
})

test('one confirmation acts across filtered pages, preserves other jobs and never appears in candidate pickers', () => {
  const s = founders()
  intake(s, 20)
  for (const [i, d] of s.roster.entries()) {
    d.job = i % 2 ? 'farm' : 'trade'
    fill(d)
  }
  const view = { ...rosterOptions('', 'farm'), page: 1, sort: 'power', filter: 'ready' }
  const { list } = rosterResults(s, 0, view)
  assert.equal(list.length, 14)
  const html = rosterSheet(s, 0, view).content
  assert.match(html, /data-act="breakthroughs"/)
  assert.match(html, /data-act="edict"/)
  for (const mode of ['teacher', 'friend', 'party']) {
    assert.doesNotMatch(rosterSheet(s, 0, rosterOptions(mode)).content, /data-act="(breakthroughs|edict)"/)
  }
  s.pill = 28
  const quote = planBreakthroughs(s, list, false)
  const preview = breakthroughSheet(s, { plan: quote, refine: false, view })
  assert.match(preview, /data-act="applyBreakthroughs"/)
  assert.match(preview, /data-act="refine"/)
  assert.match(preview, /<details/)
  for (const member of list) assert.ok(preview.includes(nameOf(member.id)))
  const named = breakthroughSheet(s, { plan: quote, refine: false, view: { ...view, query: '<test>' } })
  assert.ok(named.includes('&lt;test&gt;'))
  assert.ok(!named.includes('<test>'))
  assert.deepEqual(ids(quote.steps), ids(list))
  performBreakthroughs(s, list, false, quote)
  assert.equal(s.pill, 0)
  assert.equal(s.herb, 48)
  assert.equal(rosterSheet(s, 0, view).page, 0)
  assert.equal(rosterResults(s, 0, view).list.length, 0)
  assert.ok(s.roster.filter((d) => d.job === 'trade').every(canAdvance))
  assert.deepEqual(reload(s), s)
})

test('the same safe breakthrough policy handles the whole sect each month and while in retreat', () => {
  const s = founders()
  for (const d of s.roster) fill(d)
  s.pill = 0
  s.herb = 1000
  // Keep the winter invasion from interrupting this scheduling test.
  s.factions[2].trust = 0
  s.edict = true
  const manual = reload(s)
  manual.edict = false
  const report = nextMonth(s, () => 0)
  const base = nextMonth(manual, () => 0)
  assert.equal(base.ready.length, 9)
  assert.equal(report.promoted, 9)
  assert.equal(report.ready.length, 0)
  performBreakthroughs(manual, manual.roster, true)
  assert.deepEqual({ ...manual, edict: true }, s)
  resolveEvent(s, 1)
  const group = gateVisitors(s)
  const result = retreat(s, 12)
  assert.ok(result.promoted > 0)
  assert.equal(result.elapsed, 12)
  assert.ok(gateVisitors(s).every((id) => !group.includes(id)))
  assert.deepEqual(reload(s), s)
})

test('a full hall of 1000 ready disciples can advance exactly once, without advancing the calendar', () => {
  const s = founders()
  s.level.hall = 10
  s.jade = 100000
  for (let i = 0; i < 10; i++) intake(s, 100)
  for (const d of s.roster) fill(d)
  s.pill = 2000
  const quote = planBreakthroughs(s, s.roster, false)
  assert.equal(quote.steps.length, 1000)
  assert.equal(performBreakthroughs(s, s.roster, false, quote).steps.length, 1000)
  assert.ok(s.roster.every((d) => d.rank === 1 && !canAdvance(d)))
  assert.equal(s.pill, 0)
  assert.equal(s.month, 0)
  assert.equal(s.fame, 10016)
  assert.deepEqual(reload(s), s)
})

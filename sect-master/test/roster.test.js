import test from 'node:test'
import assert from 'node:assert/strict'
import { intake, jobs, need, newGame, strength } from '../src/game.js'
import { ageOf, lifespan, nameOf } from '../src/lineage.js'
import { jobsText, ui as t, v4 as v } from '../src/copy.js'
import { MenuTrail } from '../src/navigation.js'
import {
  directoryContent,
  directoryPage,
  mountainDuties,
  rosterOptions,
  rosterResults,
  rosterSheet,
} from '../src/roster.js'

function fullHall() {
  const s = newGame()
  s.level.hall = 10
  s.jade = 100000
  for (let n = 0; n < 10; n++) intake(s, 100)
  assert.equal(s.roster.length, 1000)
  return s
}

const persons = (html) => Array.from(html.matchAll(/data-act="person:(\d+)"/g), (m) => Number(m[1]))
const ids = (rows) => rows.map((d) => d.id)

test('the dropdown only renders one page of three, in admission order', () => {
  const s = fullHall()
  const first = directoryPage(s.roster, 0)
  assert.equal(first.pages, 334)
  assert.equal(first.rows.length, 3)
  const shown = []
  for (let i = 0; i < first.pages; i++) {
    const entry = directoryPage(s.roster, i)
    assert.ok(entry.rows.length <= 3)
    shown.push(...persons(directoryContent(entry)))
  }
  assert.deepEqual(shown, ids(s.roster))
  assert.equal(directoryPage(s.roster, 500).page, 333)
  assert.equal(directoryPage(s.roster, -1).page, 0)
  const short = directoryPage(s.roster.slice(0, 3), 333)
  assert.equal(short.page, 0)
  assert.doesNotMatch(directoryContent(short), /directoryPage:/)
})

test('a selected page survives viewing and updating a disciple without copying the save', () => {
  const s = fullHall()
  const before = directoryPage(s.roster, 7)
  const d = before.rows[1]
  d.xp = need(d)
  const updated = directoryPage(s.roster, 7)
  assert.deepEqual(ids(updated.rows), ids(before.rows))
  assert.ok(directoryContent(updated).includes(t.pending))
  d.xp = 0
  d.job = 'trade'
  assert.ok(directoryContent(directoryPage(s.roster, 7)).includes(jobsText.trade))
})

test('one walker per occupied assignment represents exactly its current group', () => {
  const s = fullHall()
  for (const d of s.roster) d.job = 'train'
  assert.deepEqual(mountainDuties(s.roster), [{ id: s.roster[0].id, job: 'train' }])
  for (const [i, job] of jobs.entries()) s.roster[999 - i].job = job
  const reps = mountainDuties(s.roster)
  assert.deepEqual(
    reps.map((w) => w.job),
    jobs
  )
  for (const rep of reps) {
    const { list } = rosterResults(s, 0, rosterOptions('', rep.job))
    assert.equal(list[0].id, rep.id)
    assert.ok(list.every((d) => d.job === rep.job))
  }
  s.roster.at(-2).job = 'train'
  assert.equal(mountainDuties(s.roster).length, 3)
  assert.equal(rosterResults(s, 0, rosterOptions('', jobs[1])).list.length, 0)
})

test('the main roll groups across page boundaries and sorts inside each group without mutating the save', () => {
  const s = fullHall()
  const before = structuredClone(s)
  const view = rosterOptions()
  const { list, groups } = rosterResults(s, 0, view)
  assert.deepEqual(
    ids(list),
    jobs.flatMap((job) => ids(s.roster.filter((d) => d.job === job)))
  )
  assert.deepEqual(Object.keys(groups), jobs)
  const shown = []
  for (let i = 0; i < 100; i++) {
    const { content } = rosterSheet(s, 0, { ...view, page: i })
    const rows = list.slice(i * 10, i * 10 + 10)
    const headings = Object.keys(jobsText).filter((job) => rows.some((d) => d.job === job))
    assert.equal((content.match(/class="duty-title"/g) ?? []).length, headings.length)
    for (const job of headings) assert.ok(content.includes('aria-labelledby="duty-' + job + '"'))
    assert.deepEqual(persons(content), ids(rows))
    shown.push(...persons(content))
  }
  assert.equal(new Set(shown).size, 1000)
  const byStrength = rosterResults(s, 0, { ...view, sort: 'power' }).groups
  const byAge = rosterResults(s, 0, { ...view, sort: 'age' }).groups
  const years = (d) => lifespan(d) - ageOf(s, d)
  for (const job of jobs) {
    assert.ok(byStrength[job].every((d, i, all) => !i || strength(all[i - 1]) >= strength(d)))
    assert.ok(byAge[job].every((d, i, all) => !i || years(all[i - 1]) <= years(d)))
  }
  assert.deepEqual(s, before)
})

test('search, status filters, counts and batch assignments share the same set, including off-page matches', () => {
  const s = fullHall()
  const view = { ...rosterOptions('', 'farm'), page: 2, bulk: true }
  const { list } = rosterResults(s, 0, view)
  assert.ok(list.length > 200)
  assert.equal(persons(rosterSheet(s, 0, view).content).length, 10)
  const sample = list.at(-1)
  sample.post = 1
  sample.xp = need(sample)
  for (const filter of ['ready', '1']) {
    const result = rosterResults(s, 0, { ...view, filter })
    assert.deepEqual(ids(result.list), [sample.id])
    assert.equal(result.groups.farm.length, 1)
    assert.equal(rosterSheet(s, 0, { ...view, filter }).page, 0)
  }
  const match = rosterResults(s, 0, { ...view, query: nameOf(sample.id) })
  assert.ok(match.list.includes(sample))
  assert.ok(match.list.every((d) => d.job === 'farm' && nameOf(d.id) === nameOf(sample.id)))
  const other = s.roster.filter((d) => d.job !== 'farm').map((d) => [d.id, d.job])
  for (const d of list) d.job = 'trade'
  const empty = rosterSheet(s, 0, view)
  assert.equal(empty.page, 0)
  assert.ok(empty.content.includes(v.empty))
  assert.equal(persons(empty.content).length, 0)
  assert.equal(rosterResults(s, 0, view).groups.farm.length, 0)
  const lookup = new Map(s.roster.map((d) => [d.id, d.job]))
  assert.ok(other.every(([id, job]) => lookup.get(id) === job))
})

test('candidate pickers retain eligibility and power ranking independently of the main view', () => {
  const s = newGame()
  s.roster[1].rank = 3
  s.roster[1].post = 1
  const teacher = rosterOptions('teacher')
  assert.deepEqual(ids(rosterResults(s, 0, teacher).list), [1])
  assert.deepEqual(ids(rosterResults(s, 0, rosterOptions('friend')).list), [1, 2])
  const party = rosterOptions('party')
  assert.equal(party.sort, 'power')
  assert.deepEqual(ids(rosterResults(s, 0, { ...party, filter: 'patrol' }).list), [2])
  const html = rosterSheet(s, 0, party).content
  assert.match(html, /data-act="select:/)
  assert.doesNotMatch(html, /data-act="(duty|bulk|person):?/)
})

test('nested details, a temporary picker and training restore group, draft, focus and fractional scroll offset', () => {
  const trail = new MenuTrail()
  const rosterView = { ...rosterOptions('', 'patrol'), sort: 'power', page: 3, bulk: true }
  const roster = { route: 'roster', rosterView }
  const position = { top: 482.6666, focus: 'person:42', draft: 'unsubmitted' }
  const hero = { route: 'person', selected: 42 }
  trail.visit(roster)
  trail.visit(hero, position)
  trail.visit({ route: 'relations', selected: 42 })
  trail.visit({ route: 'roster', rosterView: rosterOptions('', 'farm') })
  trail.visit({ route: 'roster', rosterView: rosterOptions('teacher') })
  assert.equal(trail.back().route, 'relations')
  assert.equal(trail.back().selected, 42)
  trail.visit({ route: 'library', selected: 42 })
  assert.equal(trail.back().selected, 42)
  assert.deepEqual(trail.back(), { ...roster, ...position })
})

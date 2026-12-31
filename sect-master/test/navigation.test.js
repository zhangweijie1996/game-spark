import test from 'node:test'
import assert from 'node:assert/strict'
import { MenuTrail } from '../src/navigation.js'

test('learning returns to the original disciple, even after switching targets', () => {
  const trail = new MenuTrail()
  const list = { route: 'roster', filter: 'farm', sort: 'power', query: 'A', page: 7, bulk: true }
  const person = { route: 'person', selected: 23 }
  trail.visit(list)
  trail.visit(person, { top: 216, focus: 'person:23' })
  trail.visit({ route: 'library', selected: 23 }, { top: 40, focus: 'library' })
  assert.equal(trail.visit({ route: 'library', selected: 4 }), false)
  assert.equal(trail.previous.selected, 23)
  assert.deepEqual(trail.back(), { ...person, top: 40, focus: 'library' })
  trail.visit(person)
  assert.deepEqual(trail.back(), { ...list, top: 216, focus: 'person:23' })
  assert.equal(trail.previous, undefined)
})

test('the same building can be reached from construction, trials or the mountain', () => {
  const trail = new MenuTrail()
  for (const route of ['build', 'journey', 'arts']) {
    trail.visit({ route })
    trail.visit({ route: 'library' })
    assert.equal(trail.back().route, route)
    trail.clear()
  }
  trail.visit({ route: 'library' })
  assert.equal(trail.back(), undefined)
})

test('nested disciple profiles and temporary pickers keep independent callers', () => {
  const trail = new MenuTrail()
  for (const selected of [5, 8]) {
    trail.visit({ route: 'person', selected })
    trail.visit({ route: 'relations', selected })
  }
  trail.visit({ route: 'roster', mode: 'teacher' })
  trail.visit({ route: 'roster', mode: 'teacher', page: 1 })
  assert.deepEqual(trail.back(), { route: 'relations', selected: 8 })
  assert.deepEqual(trail.back(), { route: 'person', selected: 8 })
  assert.deepEqual(trail.back(), { route: 'relations', selected: 5 })
  assert.deepEqual(trail.back(), { route: 'person', selected: 5 })
})

test('battle results and succession skip completed steps on return', () => {
  const trail = new MenuTrail()
  trail.visit({ route: 'journey', slot: 1 })
  trail.visit({ route: 'battle' })
  trail.visit({ route: 'result' })
  assert.deepEqual(trail.back(), { route: 'journey', slot: 1 })
  trail.visit({ route: 'person', selected: 2 })
  trail.visit({ route: 'inherit' })
  trail.visit({ route: 'hall' })
  assert.deepEqual(trail.back(), { route: 'person', selected: 2 })
})

test('retiring a disciple drops obsolete details but retains the roster', () => {
  const trail = new MenuTrail()
  trail.visit({ route: 'summary' })
  trail.visit({ route: 'roster', page: 5 })
  trail.visit({ route: 'person', selected: 0 })
  trail.visit({ route: 'book', selected: 0 })
  trail.visit({ route: 'ascend', selected: 0 })
  trail.refresh([{ id: 1 }])
  trail.visit({ route: 'legacy' })
  assert.deepEqual(trail.back(), { route: 'roster', page: 5 })
  assert.equal(trail.previous, undefined)
})

test('a later expedition never opens an obsolete trial result on the way back', () => {
  const trail = new MenuTrail()
  for (const route of ['journey', 'battle', 'result', 'world', 'result']) trail.visit({ route })
  assert.equal(trail.back().route, 'world')
  assert.equal(trail.back().route, 'journey')
  assert.equal(trail.previous, undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  brew,
  choices,
  forge,
  learn,
  need,
  newGame,
  nextMonth,
  partyPower,
  readSave,
  recruit,
  resolveEvent,
  trial,
} from '../src/game.js'
import { tutorial } from '../src/copy.js'
import { firstTrialLesson } from '../src/tutorial.js'

function check(s, kind) {
  const before = structuredClone(s)
  const lesson = firstTrialLesson(s)
  assert.deepEqual(s, before)
  assert.equal(lesson.kind, kind)
  assert.ok(tutorial.hint[kind](lesson).length)
  assert.doesNotMatch(tutorial.hint[kind](lesson), /undefined|NaN/)
  return lesson
}

test('The four introductory steps work for every event and survive a reload', () => {
  for (let event = 0; event < choices.length; event++) {
    const s = newGame()
    const lesson = check(s, 'practice')
    assert.equal(lesson.left, 36)
    assert.equal(lesson.id, 0)
    nextMonth(s)
    s.previous = s.pending = event
    const restored = readSave(JSON.stringify(s))
    const choice = check(restored, 'event')
    assert.equal(choice.focus, 'choose:1')
    assert.ok(Object.values(choices[event][choice.free]).every((delta) => delta >= 0))
    assert.ok(resolveEvent(restored, choice.free))
    const up = check(restored, 'steady')
    assert.equal(up.required, 2)
    assert.equal(up.route, 'person:0')
    const power = partyPower(restored, restored.party)
    assert.ok(advance(restored, restored.roster[up.id], true, () => 0.999))
    const fight = check(restored, 'fight')
    assert.equal(fight.power, fight.goal)
    assert.equal(fight.power - power, 55)
    assert.ok(trial(restored).won)
    assert.equal(firstTrialLesson(readSave(JSON.stringify(restored))), null)
  }
})

test('Recover from spending pills or herbs and from a failed ordinary advance', () => {
  const s = newGame()
  nextMonth(s)
  s.previous = s.pending = 5
  resolveEvent(s, 0)
  const make = check(s, 'brew')
  assert.equal(make.missing, 1)
  s.herb = make.herbs - 1
  assert.equal(check(s, 'grow').missing, 1)
  nextMonth(s)
  assert.equal(check(s, 'brew').focus, 'brew:1')
  assert.ok(brew(s, 1))
  check(s, 'steady')
  assert.equal(
    advance(s, s.roster[0], false, () => 0.999),
    false
  )
  assert.equal(check(s, 'advance').required, 1)
  assert.ok(advance(s, s.roster[0], false, () => 0.999))
  check(s, 'fight')
})

test('An early defeat and a different way to gain power respect the monthly limit', () => {
  const s = newGame()
  assert.equal(trial(s).won, false)
  check(s, 'practice')
  assert.ok(learn(s, s.roster[0], 'sword'))
  assert.ok(forge(s, s.roster[0]))
  assert.equal(check(s, 'retry').route, 'next')
  nextMonth(s)
  check(s, 'event')
  resolveEvent(s, 1)
  check(s, 'fight')
})

test('Use actual party, jobs and auto-promotion instead of assuming a fixed hero', () => {
  const s = newGame()
  s.roster[0].job = 'trade'
  assert.equal(check(s, 'wait').months, 4)
  assert.ok(recruit(s, 3))
  s.party = [2, 3, 1]
  s.roster[0].xp = need(s.roster[0])
  s.roster[3].xp = need(s.roster[3]) - 1
  assert.equal(check(s, 'practice').id, 3)
  nextMonth(s)
  resolveEvent(s, 1)
  assert.equal(check(s, 'steady').route, 'person:3')
  const auto = newGame()
  auto.edict = true
  nextMonth(auto)
  check(auto, 'event')
  resolveEvent(auto, 1)
  check(auto, 'fight')
})

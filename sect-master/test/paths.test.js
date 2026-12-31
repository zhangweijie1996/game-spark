import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame } from '../src/game.js'
import { previewPath, confirmPath, switchFee } from '../src/lineage.js'

test('all six paths can be previewed and cancelled without changing the save', () => {
  const s = newGame()
  s.jade = 0
  const before = JSON.stringify(s)
  for (let to = 1; to <= 6; to++) {
    const offer = previewPath(s, s.roster[0], to)
    assert.equal(offer.fee, 0)
    assert.equal(offer.to, to)
  }
  assert.equal(JSON.stringify(s), before)
})

test('the first confirmed path is free and a confirmed switch charges exactly once', () => {
  const s = newGame()
  const d = s.roster[1]
  s.jade = 80
  const original = d.trace.length
  const first = previewPath(s, d, 1)
  assert.ok(confirmPath(s, d, first))
  assert.equal(d.path, 1)
  assert.equal(s.jade, 80)
  assert.equal(previewPath(s, d, 1), null)
  const before = JSON.stringify(s)
  const change = previewPath(s, d, 3)
  assert.equal(change.fee, 80)
  assert.equal(JSON.stringify(s), before)
  assert.ok(confirmPath(s, d, change))
  assert.equal(confirmPath(s, d, change), false)
  assert.equal(d.path, 3)
  assert.equal(s.jade, 0)
  assert.equal(d.trace.length, original + 2)
})

test('stale or unaffordable path confirmations cannot spend stones or alter another disciple', () => {
  const s = newGame()
  const [a, b] = s.roster
  a.path = 2
  b.path = 2
  const offer = previewPath(s, a, 4)
  assert.equal(confirmPath(s, b, offer), false)
  assert.equal(confirmPath(s, a, { ...offer, fee: 0 }), false)
  s.jade = switchFee - 1
  const before = JSON.stringify(s)
  assert.equal(previewPath(s, a, 4), null)
  assert.equal(confirmPath(s, a, offer), false)
  for (const to of [-1, 0, 1.2, 7]) assert.equal(previewPath(s, s.roster[2], to), null)
  assert.equal(JSON.stringify(s), before)
})

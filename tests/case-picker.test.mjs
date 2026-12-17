import test from 'node:test'
import assert from 'node:assert/strict'
import {
  playerCases,
  defaultCase,
  hasExpress,
  lab,
  tier,
} from '../sim/cases.mjs'
import {
  boardModes,
  boardSeed,
  newGameCase,
  globalBoard,
} from '../lib/caseNames.mjs'

test('the global leaderboard is independent from the new-game default', () => {
  assert.equal(boardSeed(), globalBoard)
  assert.equal(boardSeed('global'), globalBoard)
  assert.equal(boardSeed('invalid'), globalBoard)
  assert.equal(newGameCase(), 811)
  assert.equal(boardModes[0], tier(defaultCase))
  assert.deepEqual(boardModes, [800, 400, 200, 0])
  for (const id of playerCases) {
    assert.equal(boardSeed(String(id)), lab(id) ? globalBoard : id)
    assert.equal(newGameCase(id), hasExpress(id) ? 911 : 811)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestName } from '../lib/nicknames.mjs'
test('a shuffled nickname changes and matches publication rules', () => {
  let last = ''
  for (let i = 0; i < 3000; i++) {
    const suggestion = suggestName(last)
    assert.notEqual(suggestion, last)
    assert.match(suggestion, /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,25}$/u)
    assert.match(suggestion, /^[a-z]+-[a-z]+-[0-9]{2}$/)
    last = suggestion
  }
})

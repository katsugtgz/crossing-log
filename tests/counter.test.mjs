import { Playback } from '../public/playback.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { detect, analyze } from '../public/vision.js'

// Fixtures are pixel buffers, independent of the video generator or reference counts.
function frame(...centers) {
  const data = new Uint8ClampedArray(320 * 180 * 4)
  for (const [cx, cy = 55] of centers)
    for (let x = cx - 17; x < cx + 17; x++)
      for (let y = cy - 14; y < cy + 14; y++) data.set([197, 139, 83, 255], 4 * (320 * y + x))
  return { data, width: 320, height: 180 }
}

test('finds two cartons in different lanes and ignores an empty frame', () => {
  assert.deepEqual(detect(frame()), [])
  const boxes = detect(frame([60, 55], [200, 125]))
  assert.equal(boxes.length, 2)
  assert.ok(Math.abs(boxes[0].cx - 60) < 2)
  assert.ok(Math.abs(boxes[1].cx - 200) < 2)
})

test('a parcel rocking on the boundary trips the simple rule twice but the tracked rule once', () => {
  const positions = [130, 145, 155, 163, 157, 165, 180]
  const rows = analyze(positions.map((x) => detect(frame([x]))))
  assert.deepEqual(rows.at(-1).counts, [2, 1])
  assert.deepEqual(
    rows.filter((r) => r.events.length).map((r) => r.events[0].rules),
    [[0, 1], [0]],
  )
})

test('tracking bridges a short camera dropout but forgets stale tracks', () => {
  const gap = (n) => [frame([143]), ...Array.from({ length: n }, () => frame()), frame([176])]
  assert.deepEqual(analyze(gap(8).map(detect)).at(-1).counts, [0, 1])
  assert.deepEqual(analyze(gap(22).map(detect)).at(-1).counts, [0, 0])
})

test('replay and seek preserve the log, muting suppresses only new in-app alerts', () => {
  const events = [{ index: 2 }, { index: 5 }, { index: 8 }]
  const run = new Playback(events)
  assert.deepEqual(run.advance(2), [events[0]])
  run.muted = true
  assert.deepEqual(run.advance(6), [])
  assert.equal(run.held, 1)
  run.muted = false
  assert.deepEqual(run.advance(9), [events[2]])
  run.seek(0)
  assert.equal(run.held, 1)
  assert.deepEqual(run.advance(2), [events[0]])
  assert.equal(run.events.length, 3)
})

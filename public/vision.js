// Pixel coordinates are always in a downsampled 320 x 180 frame.
export function detect({ data, width, height }) {
  const mask = new Uint8Array(width * height)
  // Crop out stationary rails. Segment warm cardboard against neutral rubber.
  for (let i = width * 28; i < width * (height - 28); i++) {
    const r = data[i * 4],
      g = data[i * 4 + 1],
      b = data[i * 4 + 2]
    if (r > 105 && r > g * 1.13 && g > b * 1.19 && r - b > 45) mask[i] = 1
  }
  const stack = new Int32Array(mask.length)
  const boxes = []
  function push(i) {
    if (mask[i]) {
      mask[i] = 0
      stack[size++] = i
    }
  }
  let size = 0
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue
    let left = width,
      top = height,
      right = 0,
      bottom = 0,
      area = 0
    push(i)
    while (size) {
      const j = stack[--size],
        x = j % width,
        y = Math.floor(j / width)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      area++
      if (x > 0) push(j - 1)
      if (x < width - 1) push(j + 1)
      push(j - width)
      push(j + width)
    }
    if (area > 230 && right - left > 12 && bottom - top > 12)
      boxes.push({
        left,
        right,
        top,
        bottom,
        cx: (left + right + 1) / 2,
        cy: (top + bottom + 1) / 2,
      })
  }
  return boxes
}

export const LINE = 160
// Associate by proximity. A track can match only one detection per frame.
export function analyze(frames) {
  const tracks = []
  const counts = [0, 0]
  let nextId = 1
  return frames.map((detections, index) => {
    const events = []
    const boxes = detections.map((box) => {
      let track,
        nearest = Infinity
      for (const candidate of tracks) {
        const gap = index - candidate.last
        const distance = Math.hypot(box.cx - candidate.cx, box.cy - candidate.cy)
        if (gap > 0 && gap <= 15 && distance <= Math.min(60, 14 + gap * 4) && distance < nearest) {
          track = candidate
          nearest = distance
        }
      }
      if (!track) {
        track = { id: nextId++, counted: false }
        tracks.push(track)
      } else if (track.cx < LINE && box.cx >= LINE) {
        const rules = []
        if (track.last === index - 1) rules.push(0)
        if (!track.counted) rules.push(1)
        rules.forEach((rule) => counts[rule]++)
        if (rules.length) events.push({ index, id: track.id, rules })
        track.counted = true
      }
      Object.assign(track, { cx: box.cx, cy: box.cy, last: index })
      return { ...box, id: track.id }
    })
    return { boxes, events, counts: [...counts] }
  })
}

// The event log belongs to the analysis. Alerts only follow forward playback.
export class Playback {
  muted = false
  held = 0
  position = -1
  constructor(events) {
    this.events = events
  }
  seek(index) {
    this.position = index
  }
  advance(index) {
    const current = this.events.filter((e) => e.index > this.position && e.index <= index)
    this.position = index
    if (!this.muted) return current
    this.held += current.length
    return []
  }
}

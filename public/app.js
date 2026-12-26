import { inspect } from './decode.js'
import { Playback } from './playback.js'
import { copy } from './strings.js'
import { icon } from './icons.js'
import { LINE } from './vision.js'

const $ = (s) => document.querySelector(s)
const video = $('video'),
  canvas = $('#overlay'),
  ctx = canvas.getContext('2d')
const starts = [0, 0, 8, 16],
  ends = [24, 8, 16, 24]
const pad = (n) => String(n).padStart(2, '0')
const clock = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60))
const stamp = (t) => clock(t) + '.' + pad(Math.floor((t % 1) * 100))
let lang =
  (new URLSearchParams(location.search).get('lang') || navigator.language.slice(0, 2)) === 'id'
    ? 'id'
    : 'en'
let t = copy[lang],
  scene = 0,
  fps = 24,
  rows,
  truth,
  log,
  start = 0,
  end = 576
let frame = -1,
  filtered = false,
  boxes = true,
  active = -1,
  timer,
  playing = false
const notify = $('#notification')
function label(sel, key) {
  const node = $(sel)
  node.title = t[key]
  node.setAttribute('aria-label', t[key])
}
let failed = false
function translate() {
  t = copy[lang]
  document.documentElement.lang = lang
  document.title = t.title + ' · Crossing Log'
  document.querySelectorAll('[data-t]').forEach((node) => (node.textContent = t[node.dataset.t]))
  for (const l of ['en', 'id']) $('#' + l).setAttribute('aria-pressed', lang === l)
  for (const k of ['restart', 'seek', 'boxes', 'speed', 'close']) label('#' + k, k)
  label('#about', 'how')
  label('#help', 'how')
  $('#guide').innerHTML = t.guide.map(([a, b]) => `<p><b>${a}</b>${b}</p>`).join('')
  $('#scenes').innerHTML = t.scenes
    .map(
      (s, i) =>
        `<button data-scene="${i}" aria-pressed="${scene === i}" ${!rows ? 'disabled' : ''}>${icon(['all', 'move', 'wave', 'lost'][i])}${s}</button>`,
    )
    .join('')
  $('#loading').textContent = failed ? t.error : t.loading + '…'
  notify.hidden = true
  updatePlayer()
  if (rows) renderReport()
}
function updatePlayer() {
  $('#play').innerHTML = icon(playing ? 'pause' : 'play')
  label('#play', playing ? 'pause' : 'play')
  const expanded = document.fullscreenElement || $('.viewer').classList.contains('big')
  $('#expand').innerHTML = icon(expanded ? 'collapse' : 'expand')
  label('#expand', expanded ? 'collapse' : 'expand')
  const muted = log?.muted
  $('#alerts').innerHTML = icon(muted ? 'mute' : 'bell') + (muted ? t.resume : t.mute)
  $('#alerts').setAttribute('aria-pressed', !!muted)
  $('#held').hidden = !(muted || log?.held)
  $('#held').textContent =
    (muted ? t.muted + ' ' : '') + (log?.held ? t.held + ' · ' + log.held : '')
}
function renderReport() {
  const duration = (end - start) / fps
  $('#scope').textContent = t.scope + ' · ' + duration + t.seconds
  const totals = [
    truth.filter((i) => i >= start && i < end).length,
    ...[0, 1].map((rule) => log.events.filter((e) => e.rules.includes(rule)).length),
  ]
  const max = Math.max(...totals, 1)
  $('#metrics').innerHTML = totals
    .map((n, i) => {
      const delta = n - totals[0]
      return `<div class="metric" style="--tone:${['#d7dce2', 'var(--purple)', 'var(--lime)'][i]}">
      <div><i>${icon(['package', 'line', 'box'][i])}</i><b>${t.metrics[i]}</b><span class="flex"></span>
      ${delta ? '<small>' + (delta > 0 ? '+' : '') + delta + '</small>' : ''}<strong>${n}</strong></div>
      <div class="bar" aria-hidden="true">${'<span class="on"></span>'.repeat(n) + '<span></span>'.repeat(max - n)}</div></div>`
    })
    .join('')
  const differences = log.events.filter((e) => e.rules.length === 1)
  $('#ticks').innerHTML = differences
    .map((e) => `<b style="left:${((e.index - start) * 100) / (end - start - 1)}%"></b>`)
    .join('')
  const repeats = differences.filter((e) => e.rules[0] === 0).length
  $('#finding').textContent = t.finding(differences.length)
  $('#explain').textContent = t.explain(repeats, differences.length - repeats)
  $('#insight i').style.color = differences.length ? 'var(--orange)' : 'var(--lime)'
  $('#insight i').innerHTML = icon(differences.length ? 'pulse' : 'check')
  const list = filtered ? differences : log.events
  $('#total').textContent = list.length
  $('#events').innerHTML =
    list
      .map((e) => {
        const status = e.rules.length === 2 ? 'match' : e.rules[0] === 0 ? 'repeat' : 'miss'
        const time = stamp((e.index - start) / fps)
        const rule = (i) =>
          `<span>${icon(e.rules.includes(i) ? 'check' : 'dash')}<span class="ruleword">${e.rules.includes(i) ? t.counted : t.skip}</span></span>`
        return `<button class="row" data-frame="${e.index}" title="${t.jump}" aria-label="${t.jump} ${time}, ${t.parcel} ${e.id}, ${t[status]}">
    <span>${time}</span><span>#${pad(e.id)}</span>${rule(0)}${rule(1)}
    <span class="result ${status === 'match' ? '' : 'bad'}">${icon(status === 'match' ? 'check' : 'pulse')}${t[status]}</span>${icon('right')}</button>`
      })
      .join('') || `<p>${t.empty}</p>`
  active = -1
  highlight()
}
function highlight() {
  const event = log.events.findLast((e) => e.index <= frame)
  if (active === event?.index) return
  active = event?.index
  $('#events .current')?.classList.remove('current')
  $('#events [data-frame="' + active + '"]')?.classList.add('current')
}
function draw() {
  ctx.clearRect(0, 0, 1280, 720)
  if (!boxes) return
  ctx.strokeStyle = '#c1ff6a'
  ctx.fillStyle = '#c1ff6a'
  ctx.lineWidth = 3
  ctx.setLineDash([13, 8])
  ctx.beginPath()
  ctx.moveTo(LINE * 4, 0)
  ctx.lineTo(LINE * 4, 720)
  ctx.stroke()
  ctx.setLineDash([])
  for (const b of rows[frame].boxes) {
    const x = b.left * 4 - 7,
      y = b.top * 4 - 7,
      w = (b.right - b.left + 1) * 4 + 14,
      h = (b.bottom - b.top + 1) * 4 + 14
    ctx.strokeStyle = '#c1ff6a'
    ctx.lineWidth = 4
    ctx.beginPath()
    for (const sx of [1, -1])
      for (const sy of [1, -1]) {
        const a = sx === 1 ? x : x + w,
          d = sy === 1 ? y : y + h
        ctx.moveTo(a + sx * 21, d)
        ctx.lineTo(a, d)
        ctx.lineTo(a, d + sy * 21)
      }
    ctx.stroke()
    ctx.fillStyle = '#c1ff6a'
    const left = Math.max(3, Math.min(x - 2, 1212))
    ctx.fillRect(left, y - 32, 64, 31)
    ctx.fillStyle = '#15210d'
    ctx.font = 'bold 22px Jet,monospace'
    ctx.fillText('#' + pad(b.id), left + 11, y - 9)
  }
}
function show(index, announce = false) {
  if (index === frame) return
  frame = index
  const fraction = (frame - start) / (end - start - 1)
  $('#seek').value = frame
  $('#played').style.width = fraction * 100 + '%'
  $('#now').textContent = clock(frame === end - 1 ? (end - start) / fps : (frame - start) / fps)
  $('#seek').setAttribute('aria-valuetext', stamp((frame - start) / fps))
  draw()
  highlight()
  if (!announce) {
    log.seek(index)
    notify.hidden = true
    return
  }
  const held = log.held
  const event = log.advance(index).at(-1)
  if (log.held !== held) updatePlayer()
  if (event) {
    notify.textContent =
      '#' +
      pad(event.id) +
      '  ·  ' +
      (event.rules.length === 2 ? t.cross : event.rules[0] === 0 ? t.repeat : t.miss)
    notify.classList.toggle('bad', event.rules.length === 1)
    notify.hidden = false
    clearTimeout(timer)
    timer = setTimeout(() => (notify.hidden = true), 850)
  }
}
function seek(index) {
  video.currentTime = (index + 0.25) / fps
  show(index)
  log.seek(index)
  notify.hidden = true
}
let animation
function pause() {
  cancelAnimationFrame(animation)
  playing = false
  video.pause()
  updatePlayer()
}
function play() {
  if (frame >= end - 1) seek(start)
  if (!playing) animation = requestAnimationFrame(loop)
  playing = true
  updatePlayer()
  video.play().catch((e) => {
    if (e.name !== 'AbortError') pause()
  })
}
function sync() {
  if (!playing || video.seeking) return
  const i = Math.floor(video.currentTime * fps)
  if (i >= end || video.ended) {
    show(end - 1, true)
    pause()
    if (end < rows.length) seek(end - 1)
  } else if (i >= start) show(i, true)
}
function loop() {
  sync()
  if (playing) animation = requestAnimationFrame(loop)
}
function choose(i, autoplay) {
  pause()
  scene = i
  start = starts[i] * fps
  end = ends[i] * fps
  const newLog = new Playback(rows.slice(start, end).flatMap((r) => r.events))
  if (log) {
    newLog.muted = log.muted
    newLog.held = log.held
  }
  log = newLog
  $('#seek').min = start
  $('#seek').max = end - 1
  $('#end').textContent = clock((end - start) / fps)
  frame = -1
  seek(start)
  translate()
  if (autoplay) play()
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
for (const l of ['en', 'id'])
  $('#' + l).onclick = () => {
    lang = l
    const url = new URL(location.href)
    url.searchParams.set('lang', l)
    history.replaceState(null, '', url)
    translate()
  }
$('#help').onclick = $('#about').onclick = () => {
  pause()
  $('dialog').showModal()
}
$('#close').onclick = () => $('dialog').close()
$('#play').onclick = () => (playing ? pause() : play())
$('#restart').onclick = () => {
  seek(start)
  play()
}
$('#speed').onchange = (e) => {
  video.playbackRate = +e.target.value
}
$('#boxes').onclick = () => {
  boxes = !boxes
  $('#boxes').setAttribute('aria-pressed', boxes)
  if (rows) draw()
}
$('#alerts').onclick = () => {
  log.muted = !log.muted
  notify.hidden = true
  updatePlayer()
}
$('#filter').onclick = () => {
  filtered = !filtered
  $('#filter').setAttribute('aria-pressed', filtered)
  renderReport()
}
$('#scenes').onclick = (e) => {
  const button = e.target.closest('button')
  if (rows && button) {
    choose(+button.dataset.scene, true)
    $('#scenes [aria-pressed=true]').focus({ preventScroll: true })
  }
}
$('#seek').oninput = (e) => {
  pause()
  seek(+e.target.value)
}
$('#events').onclick = (e) => {
  const button = e.target.closest('button')
  if (button) {
    pause()
    seek(+button.dataset.frame)
    $('.viewer').scrollIntoView({ block: 'nearest' })
  }
}
$('#expand').onclick = async () => {
  const viewer = $('.viewer')
  if (document.fullscreenElement) await document.exitFullscreen()
  else if (viewer.classList.contains('big')) viewer.classList.remove('big')
  else
    try {
      await viewer.requestFullscreen()
    } catch {
      viewer.classList.add('big')
    }
  updatePlayer()
}
document.addEventListener('fullscreenchange', updatePlayer)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('.viewer').classList.remove('big')
    updatePlayer()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
video.addEventListener('ended', sync)
const controls = ['play', 'restart', 'seek', 'alerts', 'filter']
controls.forEach((id) => ($('#' + id).disabled = true))
translate()
try {
  const result = await inspect(
    video,
    (i, total) =>
      ($('#loading').textContent = t.loading + ' · ' + Math.round((i * 100) / total) + '%'),
  )
  truth = await fetch('./reference.json').then((r) => r.json())
  rows = result.rows
  fps = result.fps
  $('#engine').textContent = result.engine + ' · ' + fps + ' FPS · 1280×720'
  $('#loading').hidden = true
  controls.forEach((id) => ($('#' + id).disabled = false))
  choose(0, !matchMedia('(prefers-reduced-motion: reduce)').matches && !$('dialog').open)
  document.body.dataset.ready = 'true'
} catch (error) {
  failed = true
  console.error(error)
  $('#loading').textContent = t.error
}

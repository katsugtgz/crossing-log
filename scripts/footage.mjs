// Offline, deterministic overhead conveyor. Only the encoded video goes to vision.js.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, writeFileSync } from 'node:fs'
GlobalFonts.registerFromPath('public/fonts/jetbrains-mono.woff2', 'Labels')
const W = 1280,
  H = 720,
  fps = 24,
  frames = 24 * fps
let seed = 230
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function layer(w, h, draw) {
  const canvas = createCanvas(w, h)
  const old = c
  c = canvas.getContext('2d')
  draw()
  c = old
  return canvas
}
let c
function rect(x, y, w, h, col) {
  c.fillStyle = col
  c.fillRect(x, y, w, h)
}
function gradient(x, y, w, h, colors, across = false) {
  const g = c.createLinearGradient(x, y, x + (across ? w : 0), y + (across ? 0 : h))
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  rect(x, y, w, h, g)
}
function grain(w, h, n, max = 0.14) {
  for (let i = 0; i < n; i++) {
    c.globalAlpha = rand() * max
    rect(rand() * w, rand() * h, 1 + rand() * 3, rand() * 1.7, rand() > 0.5 ? '#fff' : '#000')
  }
  c.globalAlpha = 1
}
function text(str, x, y, size, color = '#31261e') {
  c.fillStyle = color
  c.font = 'bold ' + size + 'px Labels, monospace'
  c.fillText(str, x, y)
}
function screw(x, y) {
  c.save()
  c.translate(x, y)
  c.rotate(rand() * 3)
  for (const [s, col] of [
    [9, '#1a1c1f'],
    [7, '#868d92'],
    [5, '#4e5358'],
    [3, '#202222'],
  ]) {
    c.beginPath()
    for (let i = 0; i < 6; i++)
      c.lineTo(Math.cos((i * Math.PI) / 3) * s, Math.sin((i * Math.PI) / 3) * s)
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  c.restore()
}
const belt = layer(640, 520, () => {
  rect(0, 0, 640, 520, '#383d40')
  for (let x = 0; x < 640; x += 64) {
    gradient(x, 0, 64, 520, ['#15181a', '#36393c', '#404448', '#373b40', '#33373a'], true)
    rect(x, 0, 2, 520, '#151719')
    rect(x + 3, 0, 1, 520, '#606565')
    for (let i = 8; i < 64; i += 3) rect(x + i, 0, 1, 520, '#ffffff0a')
  }
  for (let i = 0; i < 520; i += 4) rect(0, i, 640, 1, '#00000021')
  for (let k = 0; k < 2; k++)
    for (let y of [137, 377]) {
      const x = 146 + k * 320
      for (let j = 0; j < 2; j++) {
        c.beginPath()
        c.moveTo(x + j * 27, y - 28)
        c.lineTo(x + j * 27 + 25, y)
        c.lineTo(x + j * 27, y + 28)
        c.strokeStyle = '#c8cfcf4d'
        c.lineWidth = 9
        c.stroke()
      }
    }
  grain(640, 520, 65000)
})
const rails = layer(W, H, () => {
  for (const bottom of [false, true]) {
    c.save()
    if (bottom) {
      c.translate(W, H)
      c.rotate(Math.PI)
    }
    rect(0, 0, W, 110, '#171a1d')
    gradient(0, 0, W, 81, ['#272c32', '#4f5358', '#303339', '#232526'])
    for (let x = 0; x < W; x += 80) {
      gradient(x, 28, 77, 44, ['#444a51', '#252a30', '#151719', '#3c4147'], true)
      rect(x + 8, 33, 4, 35, '#16181c')
    }
    gradient(0, 60, W, 30, ['#121417', '#969da1', '#53595c', '#383c40', '#171b1e'])
    for (let x = -10; x < W; x += 220) {
      rect(x, 57, 128, 31, '#2a2c2f')
      for (let j = 0; j < 5; j++) {
        c.save()
        c.translate(x + 22 * j + 16, 61)
        c.transform(1, 0, -0.55, 1, 0, 0)
        rect(0, 0, 12, 22, '#e6a52e')
        c.restore()
      }
      screw(x + 157, 73)
      screw(x + 194, 73)
    }
    gradient(0, 89, W, 20, ['#141517', '#aab1b5', '#686f73', '#252a2d', '#141619'])
    gradient(0, 109, W, 46, ['#0304059c', '#05060600'])
    c.restore()
  }
  for (let i = 0; i < W; i += 55) rect(i, 359, 26, 2, '#b8bdbf59')
  grain(W, H, 36000, 0.09)
})
function carton(i) {
  const w = [188, 220, 166, 207, 177][i % 5],
    h = [146, 176, 167, 148][i % 4]
  return layer(w + 90, h + 90, () => {
    c.translate(45 + w / 2, 45 + h / 2)
    c.rotate((rand() - 0.5) * 0.18)
    c.translate(-w / 2, -h / 2)
    c.shadowColor = '#070607df'
    c.shadowOffsetY = 15
    c.shadowOffsetX = 7
    c.shadowBlur = 17
    rect(0, 0, w, h, '#4f3524')
    c.shadowColor = 'transparent'
    rect(3, 4, w, h, '#724226')
    rect(1, 2, w, h, '#936037')
    const base = ['#ca945c', '#b67d47', '#d69d61', '#bb814c'][i % 4]
    gradient(0, 0, w, h, ['#daaa70', base, base, '#b27b45'])
    rect(0, 0, w, 2, '#efc28d')
    rect(0, 0, 2, h, '#dfb482')
    rect(0, h / 2, w, 2, '#68472a')
    rect(0, h / 2 - 15, w, 32, '#efc98a91')
    rect(0, h / 2 - 15, w, 1, '#fff6c57a')
    rect(0, h / 2 + 16, w, 1, '#6b432769')
    for (let j = 0; j < 38; j++) rect(rand() * w, h / 2 - 14, rand() * 2, 30, '#fff0bf1c')
    for (let j = 0; j < 64; j++) rect(rand() * w, rand() * h, 1, rand() * 22, '#542d131c')
    if (i % 3 === 1) rect(w * 0.67, 0, 22, h, '#ffd99455')
    c.save()
    c.translate(13, 12)
    c.rotate(rand() * 0.06 - 0.03)
    rect(0, 1, 73, 48, '#997453')
    rect(0, 0, 73, 48, '#f5f1de')
    text('CL   /   ' + String(380 + i), 5, 11, 8)
    for (let x = 5; x < 68; x += 2 + Math.floor(rand() * 3))
      rect(x, 16, rand() * 2 + 0.5, 19, '#171817')
    rect(5, 39, 38, 2, '#363330')
    rect(49, 39, 16, 2, '#85817e')
    c.restore()
    text('↑↑', w - 44, h - 15, 22)
    for (let j = 0; j < 3; j++) rect(12, h - 26 + j * 5, 32 + rand() * 24, 2, '#53331b99')
    grain(w, h, 8400, 0.19)
  })
}
const shade = layer(W, H, () => {
  const g = c.createRadialGradient(628, 302, 110, 634, 343, 810)
  g.addColorStop(0, '#ffffff0a')
  g.addColorStop(0.62, '#00081122')
  g.addColorStop(1, '#02060af2')
  rect(0, 0, W, H, g)
})
const schedule = [
  -1.34, 1, 2.65, 4.4, 6.3, 8.35, 10.25, 12.3, 14.45, 16.2, 18.1, 20.05, 22, 24.1, 25.7,
]
const boxes = schedule.map((time, i) => ({ time, i, sprite: carton(i), seen: time < 0 }))
const film = createCanvas(W, H)
c = film.getContext('2d')
const mp4 = 'public/conveyor.mp4'
const ff = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    W + 'x' + H,
    '-r',
    String(fps),
    '-i',
    '-',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-preset',
    'medium',
    '-crf',
    '24',
    '-pix_fmt',
    'yuv420p',
    '-bf',
    '0',
    '-g',
    '48',
    '-movflags',
    '+faststart',
    mp4,
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
)
const reference = []
for (let f = 0; f < frames; f++) {
  const t = f / fps
  for (let x = (Math.round(t * 232) % 640) - 640; x < W; x += 640) c.drawImage(belt, x, 100)
  c.drawImage(rails, 0, 0)
  for (const box of boxes) {
    const { i, time, sprite } = box
    const d = t - time
    let x = W / 2 + d * 232
    // A jammed carton rocks twice across the line, then moves on.
    if (i === 6 && d > 0 && d < 1.5) x = W / 2 + Math.sin((d * Math.PI * 4) / 1.5) * 29
    if (i === 6 && d >= 1.5) x -= 348
    if (x >= W / 2 && !box.seen) {
      reference.push(f)
      box.seen = true
    }
    if (x < -180 || x > W + 180) continue
    c.drawImage(
      sprite,
      Math.round(x - sprite.width / 2),
      Math.round((i % 2 ? 243 : 477) - sprite.height / 2),
    )
  }
  if (f >= 430 && f < 440) {
    // Signal loss is baked into the footage. The detector gets no timing hints.
    rect(0, 362, W, 248, '#26292d')
    for (let y = 365; y < 609; y += 5) rect(0, y, W, 1, '#44494e')
    text('SIGNAL LOST', 540, 494, 30, '#9da2a6')
  }
  c.drawImage(shade, 0, 0)
  if (!ff.stdin.write(film.data())) await once(ff.stdin, 'drain')
}
ff.stdin.end()
if ((await once(ff, 'exit'))[0]) throw Error('encoding failed')
// No B-frames. Retain byte offsets for frame-accurate, offline WebCodecs decoding.
const packets = JSON.parse(
  execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'packet=pos,size,flags',
    '-of',
    'json',
    mp4,
  ]),
).packets
const bytes = readFileSync(mp4)
const avcc = bytes.indexOf('avcC')
if (avcc < 4 || packets.length !== frames) throw Error('unexpected MP4 layout')
const samples = packets.map((p) => [+p.pos, +p.size, p.flags.includes('K') ? 1 : 0])
writeFileSync('public/frames.json', JSON.stringify({ fps, avcc, samples }))
writeFileSync('public/reference.json', JSON.stringify(reference))
console.log({ frames, reference, bytes: bytes.length })

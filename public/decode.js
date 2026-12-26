import { detect, analyze } from './vision.js'

const loaded = (el, event) =>
  new Promise((resolve, reject) => {
    const cleanup = () => {
      el.removeEventListener(event, ok)
      el.removeEventListener('error', fail)
    }
    const ok = () => {
      cleanup()
      resolve()
    }
    const fail = () => {
      cleanup()
      reject(Error('Unable to decode video'))
    }
    el.addEventListener(event, ok)
    el.addEventListener('error', fail)
  })

// Frame offsets point into the same MP4 used for playback, never to annotations.
async function decodeFrames(buffer, { samples, avcc, fps }, sample) {
  const view = new DataView(buffer)
  const description = new Uint8Array(buffer, avcc + 4, view.getUint32(avcc - 4) - 8)
  const codec =
    'avc1.' + Array.from(description.slice(1, 4), (n) => n.toString(16).padStart(2, '0')).join('')
  const config = { codec, description, hardwareAcceleration: 'prefer-software' }
  if (!(await VideoDecoder.isConfigSupported(config)).supported) throw Error('AVC unavailable')
  let failure
  const decoder = new VideoDecoder({
    output(frame) {
      try {
        sample(frame, Math.round((frame.timestamp * fps) / 1e6))
      } catch (err) {
        failure = err
      } finally {
        frame.close()
      }
    },
    error(err) {
      failure = err
    },
  })
  try {
    decoder.configure(config)
    for (let i = 0; i < samples.length; i++) {
      if (failure) throw failure
      const [start, size, key] = samples[i]
      decoder.decode(
        new EncodedVideoChunk({
          type: key ? 'key' : 'delta',
          timestamp: Math.round((i * 1e6) / fps),
          data: new Uint8Array(buffer, start, size),
        }),
      )
      if (decoder.decodeQueueSize > 12) await new Promise((resolve) => setTimeout(resolve, 5))
    }
    await decoder.flush()
    if (failure) throw failure
  } finally {
    if (decoder.state !== 'closed') decoder.close()
  }
}

export async function inspect(video, progress) {
  const [binary, meta] = await Promise.all([
    fetch('./conveyor.mp4').then((r) => r.arrayBuffer()),
    fetch('./frames.json').then((r) => r.json()),
  ])
  const src = URL.createObjectURL(new Blob([binary], { type: 'video/mp4' }))
  video.src = src
  await loaded(video, 'loadeddata')
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 180
  const c = canvas.getContext('2d', { willReadFrequently: true })
  const frames = []
  function sample(frame, i) {
    c.drawImage(frame, 0, 0, 320, 180)
    frames[i] = detect(c.getImageData(0, 0, 320, 180))
    if (i % 12 === 0) progress(i, meta.samples.length)
  }
  let engine = 'WebCodecs'
  try {
    await decodeFrames(binary, meta, sample)
    if (frames.filter(Boolean).length !== meta.samples.length) throw Error('Incomplete frame set')
  } catch {
    // Non-secure LAN origins and older browsers may not provide WebCodecs.
    engine = 'HTML Video'
    const reader = document.createElement('video')
    reader.muted = true
    reader.playsInline = true
    reader.preload = 'auto'
    reader.src = src
    await loaded(reader, 'loadeddata')
    for (let i = 0; i < meta.samples.length; i++) {
      reader.currentTime = (i + 0.5) / meta.fps
      await loaded(reader, 'seeked')
      sample(reader, i)
    }
    reader.removeAttribute('src')
    reader.load()
  }
  return { rows: analyze(frames), fps: meta.fps, engine }
}

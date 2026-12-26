# Crossing Log

[Try the live demo](https://crossing-log.naufalmahdi0902.workers.dev/?lang=en) · [Bahasa Indonesia](README.id.md)

How can a counter be off by just one when it made three mistakes? Follow cardboard boxes on a synthetic conveyor and compare two counting rules on the same video.

The project owner chose to compare rules on real video pixels, keep the footage synthetic, and separate pausing alerts from stopping playback. An AI coding agent generated the footage, wrote the application and ran the automated checks. The demo uses classical computer vision. No trained model, camera, account, analytics or backend service is required.

## Try it

With Node.js 22.19+ or a recent LTS, run `npm run dev` and open [the local demo](http://127.0.0.1:4188/?lang=en). The bundled MP4 and static files work without a dependency install. Use a current Chrome browser for the tested path.

1. Choose **Box wobble**. One parcel moves across the line three times in the same direction. The tracked rule counts it once.
2. Choose **Signal loss**. Ten frames hide one lane. Tracking connects a parcel on the other side of the line after the picture returns.
3. Choose **Full run** and **Differences only**. Click a row to pause at its frame. Press play to continue, or replay at 0.5×.
4. **Pause alerts** silences in-player notices. The suppressed total counts notifications withheld during playback, including replays. Seeking does not create alerts. The log is computed for the whole selected clip before playback and stays intact.

| Clip | Simulator reference | Line crossing | Tracked once |
| --- | ---: | ---: | ---: |
| Steady flow | 4 | 4 | 4 |
| Box wobble | 4 | 6 | 4 |
| Signal loss | 4 | 3 | 4 |
| Full run | 12 | 13 | 12 |

Fourteen event rows in the full log represent the union of both counters. An agreement is one row. Two repeated passes and one recovered crossing account for the other three rows.

## How the measurements work

- [The generator](scripts/footage.mjs) draws a deterministic 24-second scene, encodes 576 frames at 1280×720 and saves the first rightward crossing per simulated parcel in a separate reference file. The parcel starting on the far side is excluded.
- [The decoder](public/decode.js) reads H.264 video with WebCodecs. The frame index contains codec and packet offsets only. Where WebCodecs is unavailable, the browser seeks through a second muted video locally. This can be slower. Decoding and pixel rounding may shift timestamps slightly between browsers.
- [The detector](public/vision.js) downsamples to 320×180, excludes the rails, segments warm-colored pixels, groups connected regions and matches box centers by distance. It never receives the simulator positions or labels.
- Both rules use these matches. Line crossing requires two consecutive frames. Tracked once remembers IDs across up to 14 missing frames and counts each ID at most once. The UI compares the resulting events with the independent reference. Timestamps are relative to each clip.
- This is a controlled demonstration. Lighting changes, touching parcels, prolonged gaps and multiple nearby objects can break the matching. Results on this clip do not establish accuracy in a real warehouse.

## Development and checks

Install development tools with `npm ci`. Run `npm test` for pixel, counting, gap and alert checks. With Google Chrome installed, use `npm run test:browser` for end-to-end checks. Set `EXTENDED=1` to also disable WebCodecs and replace the reference with an empty list, verifying that the video counts stay independent. Set `BASE_URL` to exercise another local server.

To regenerate the bundled footage, install FFmpeg with libx264 and ffprobe, then run `npm run footage` from the project root. Keep the MP4, frames.json and reference.json together. The index is specific to that exact encode. The generator uses seeded drawing commands. Different FFmpeg or font versions can change the encoded bytes.

## Hosting

Serve only [public/](public/). All site assets are local. There is no application server, database or API key.

- **Cloudflare Workers** — use `npm run cf:dev` at [localhost port 8793](http://127.0.0.1:8793/) or `npm run cf:check` for a dry run. [wrangler.jsonc](wrangler.jsonc) targets static assets on workers.dev without a custom domain. A public deployment would be a separate `npx wrangler deploy` operation under an authenticated Cloudflare account.
- **Docker** — build on the target host with `docker build -t crossing-log:local .`. Run `docker run --rm -p 127.0.0.1:4189:8080 crossing-log:local`. For self-hosting, a local reverse proxy can terminate HTTPS on the host. The browser does the video work. The container serves static files.
- Use HTTPS or localhost for WebCodecs. Avoid rewriting the video at a CDN. Each initial load transfers roughly 4.5 MB of video before browser caching.

## License

Original code and generated example footage are available under [MIT](LICENSE). Bundled [Manrope](public/fonts/manrope-LICENSE.txt) and [JetBrains Mono](public/fonts/jetbrains-mono-LICENSE.txt) fonts retain their SIL Open Font Licenses.

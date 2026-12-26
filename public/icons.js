const paths = {
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.5',
  play: 'M7 4v16l13-8z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  restart: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  collapse: 'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6',
  box: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z',
  filter:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  bell: 'M18 9a6 6 0 0 0-12 0c0 4-2 6-3 8h18c-1-2-3-4-3-8M10 21h4',
  mute: 'M3 3l18 18M6 8c0 4-2 7-3 9h14M10 21h4M9 4q8-3 9 5l1 5',
  all: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  move: 'M3 12h18M15 6l6 6-6 6',
  wave: 'M2 12q5-14 10 0t10 0',
  lost: 'M4 17v3M9 13v7M14 9v11M19 4v16M2 2l20 20',
  pulse: 'M2 12h5l3-8 4 16 3-8h5',
  package: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5V14',
  line: 'M12 2v4m0 3v6m0 3v4M2 12h6m8 0h6M19 9l3 3-3 3',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M4 12l5 5L20 6',
  dash: 'M5 12h14',
  right: 'M9 5l7 7-7 7',
}
export const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="${['play', 'pause'].includes(name) ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[name]}"/></svg>`

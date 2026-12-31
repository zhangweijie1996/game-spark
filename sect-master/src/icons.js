const icons = {
  crest:
    'M2 29 13 12l3 4L23 5l15 24-14-13-4 5-4-2-5 7M4 31l10-4 5 1 5-4 12 7M14 34h12M8 9h6M4 12h6M28 10h7M27 13h10',
  jade: 'M4 21 15 6l14 3 7 13-17 13L4 21Z M4 21l10-2 5 16 8-14 9 1M15 6l-1 13 15-10-2 12-13-2',
  herb: 'M5 34q14-19 28-26M11 28Q4 12 22 9l13-4q-2 25-24 23ZM14 24l1-10m5 4 8 1M7 33q-6-6-4-13M13 32q6 3 16-1',
  pill: 'M11 4h18l-1 5H12zM14 10v5Q3 20 7 30Q9 37 20 36Q31 37 33 30Q37 20 26 15v-5M11 14h18M14 25l6-6 6 6-6 7zM29 14q9-1 7 7',
  fame: 'M11 36V4m1 3Q21 1 28 7l8 1-5 8 4 9q-7 2-13-2l-10 1M19 13l4-4 4 5-4 5zM6 36h10M7 7l4-5 4 5',
  sound: 'M5 16h6l9-9v26l-9-9H5zM26 13q7 7 0 14M30 8q13 12 0 24',
  mute: 'M5 16h6l9-9v26l-9-9H5zM26 15l10 10m0-10L26 25',
  settings:
    'M16 5h8l1 5 4 2 5-1 3 6-4 3v3l3 4-4 6-5-2-3 2-1 4h-7l-1-5-4-2-5 1-3-6 4-4v-3l-3-4 4-6 5 2 3-2z M26 20a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z',
  roster:
    'M17 4q3-4 6 0l-1 3M13 17q-4-12 7-11q11-1 7 11M13 16q7-4 8-8l6 8q-1 8-7 9-6-1-7-9M16 23v3L6 31l-2 5h32l-2-5-10-5v-3M13 28l8 8 6-8-9 4M12 14l-2 12m18-12 2 12',
  build:
    'M3 33h34M6 29h28M10 29V18m6 11V18m8 11V18m6 11V18M3 16Q15 14 20 5Q25 14 37 16l-4 3H7zM20 2v4M10 15l10-5 10 5M20 12v3',
  library:
    'M8 9Q1 8 4 4h24q5 2 1 6H10v20q0 5 5 5h15q5 0 5-5V9q-3 4-6 1v20q3 3 6 0M21 14v12m-5-11v8M14 31h10M3 6v21q0 3 4 3h3',
  journey:
    'M5 36l8-9m-6-6 12 12M12 23 28 6l8-2-2 8-17 16ZM16 23 32 8M3 34l4 4M7 4l8 3 4 5-5 5-7-6ZM26 21l4 4m-7 3 7 8m-9-4 12-12m-4 16 5-5',
  history: 'M6 4h24q4 1 2 5H8q-5-1-2-5m2 6v19m23-19v19M6 29h27q4 2 0 6H6q-4-3 0-6ZM13 15h12M13 20h10M13 25h6',
  next: 'M28 5A16 16 0 1 0 35 26 15 15 0 0 1 28 5ZM27 12l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM33 4v6m-3-3h6',
  more: 'M15 9l11 11-11 11',
  back: 'M25 9 14 20l11 11',
  close: 'M10 10 30 30M10 30 30 10',
  plus: 'M20 7v26M7 20h26',
  check: 'm6 21 9 9L34 9',
  event: 'M3 9h34v23H3zM3 10l17 13 17-13M4 31l11-12M36 31 25 19',
  star: 'M20 3l5 12 12 5-12 5-5 12-5-12-12-5 12-5Z',
  bag: 'M13 11 9 4l10 3 12-3-5 8M11 12h18M14 13Q-6 36 19 36q27 0 7-23M15 22l5-4 5 4-5 5zM20 16v15',
  help: 'M14 15a6 6 0 1 1 10 4q-4 3-4 6m0 4v1M36 20a16 16 0 1 1-32 0 16 16 0 1 1 32 0',
  garden: 'M21 35V16m0 9Q1 27 4 9q15 0 17 16ZM21 19Q20 5 36 4q0 14-15 15M20 31q2-10 15-10 0 9-15 10',
  world: 'M3 31 15 10l5 9 5-12 12 24H3Zm8-14 4 4 4-3m2-3 5 3 3-3M6 35h28M6 10a3 3 0 1 1 0-6 3 3 0 1 1 0 6',
  gate: 'M3 8q17 4 34 0l-3 6H6zM4 18h32M11 14v22m18-22v22M7 36h8m10 0h8M20 14v4',
  arena: 'M8 33l24-25M11 21l8 8M9 30l-4 5M15 21 27 6l9-2-2 9-15 12M18 33h19M4 15h9M6 11h4',
  furnace: 'M5 15h30m-25-4q10-9 20 0M10 16Q-2 32 20 32q22 0 10-16M12 30l-2 6m18-6 2 6M16 23l4-5 4 5-4 5Z M20 6V3',
}
export function icon(key) {
  const d = icons[key === 'hall' ? 'build' : key]
  return `<svg aria-hidden="true" viewBox="0 0 40 40" class="ico ${key}"><path d="${d}"/></svg>`
}

// The five mountain shortcuts are painted at 64 units so the silhouettes
// and the warm accents still read at phone sizes.
const medallions = {
  roster: `<circle cx="32" cy="32" r="26" fill="#cef0db"/>
    <path fill="#284e54" d="M27 14C20 2 42 2 37 14Q48 18 48 38L55 50Q34 61 10 50Q17 44 17 28Q17 17 27 14Z"/>
    <path fill="#fff0cf" d="M22 26Q29 25 34 19Q37 25 42 26Q41 37 32 40Q23 36 22 26Z"/>
    <path stroke="#eead52" stroke-width="3" d="M22 13L44 10"/>
    <path fill="#fafdf0" d="M16 55Q15 46 27 39L32 44L37 39Q49 44 48 55Z"/>
    <path fill="#42b8aa" d="M10 54L14 46L24 41L35 56ZM54 54L50 46L40 41L29 56Z"/>
    <path stroke="#245762" d="M25 29l3 1m8 0 3-1"/><path stroke="#fff8cf" d="M18 46l8 9m20-9-8 9"/>`,
  build: `<circle cx="32" cy="33" r="25" fill="#ffe4b1"/>
    <path fill="#fffae6" d="M15 30H49V51H15Z"/>
    <path stroke="#be5742" stroke-width="4" d="M17 30V50M47 30V50M25 34V50M39 34V50"/>
    <path fill="#278b83" d="M4 29Q20 28 32 15Q43 28 60 29L54 35H10Z"/>
    <path fill="#59b8a4" d="M11 17Q23 18 32 7Q42 18 53 17L48 22H16Z"/>
    <path stroke="#ffe29d" d="M14 31Q28 29 32 23Q36 29 50 31M23 18Q30 16 32 13Q35 16 41 18"/>
    <path fill="#236260" d="M29 50V40H35V50M12 50H52L56 55H8Z"/><path d="M32 3V8"/>`,
  world: `<circle cx="32" cy="33" r="26" fill="#c8ebf0"/>
    <circle cx="43" cy="19" r="9" fill="#f8ac61" stroke="none"/>
    <path fill="#8bcbb6" d="M9 48L26 11L35 29L40 23L56 48Z"/>
    <path fill="#268983" d="M3 48L18 26L33 48ZM21 48L40 23L60 48Z"/>
    <path fill="#fcffff" stroke="none" d="M18 29L11 40L18 35L23 39ZM27 17L22 28L27 23L31 27ZM40 26L31 39L40 34L49 38Z"/>
    <path d="M15 53H49M23 58H40"/><path d="M6 21H17M10 16H20M48 30H59" stroke="#fff"/>`,
  journey: `<circle cx="32" cy="32" r="25" fill="#dce6fb"/>
    <path d="M12 54L25 41" stroke-width="6"/><path d="M12 54L25 41" stroke="#d47141" stroke-width="2.5"/>
    <path fill="#fffdee" d="M19 36L45 10L59 5L54 19L28 45Z"/>
    <path fill="#85c9dd" d="M23 40L59 5L54 19L28 45Z"/>
    <path fill="#ffc777" d="M14 29L25 37L35 50L31 53L20 43L11 33Z"/>
    <path stroke="#c75139" stroke-width="3.7" d="M12 53Q8 36 23 49T55 42"/>
    <path fill="#effffe" d="M13 9L15 15L22 17L15 19L13 25L11 19L5 17L11 15Z"/>`,
  history: `<circle cx="32" cy="32" r="26" fill="#fce0cd"/>
    <g transform="rotate(10 32 32)">
    <path fill="#fff4ce" d="M15 11H51V54H15Z"/>
    <path fill="#dfa259" d="M9 8H53Q59 11 53 15H9Q3 11 9 8ZM9 49H53Q59 52 53 56H9Q3 52 9 49Z"/>
    <path stroke="#9a7540" d="M15 9V14M49 9V14M15 50V55M49 50V55"/>
    <path d="M41 22V34M34 22V40M27 22V31M21 22V28"/>
    <path fill="#d65b43" stroke="none" d="M19 35H27V43H19Z"/></g>`,
}
export function menuIcon(key) {
  return `<svg aria-hidden="true" class="ico" viewBox="0 0 64 64" stroke="#265954" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none">${medallions[key]}</svg>`
}

// A single ink landscape spans the top of each sheet. The centre is left
// open for the title and the two edge controls stay on top of the painting.
export const horizon = `<svg aria-hidden="true" class="horizon" viewBox="0 0 640 72" preserveAspectRatio="none">
  <path fill="#badfda" d="M0 28 35 7 52 20 67 16 104 38 135 22 157 33 163 31 196 52 218 47 261 64 317 60 396 48 432 51 466 31 479 36 527 11 550 21 564 15 601 30 640 18V72H0Z"/>
  <path fill="#91cfc2" d="M0 9 20 20 25 18 58 35 88 28 96 35 113 33 161 58 185 53 230 72H0ZM376 72 427 55 449 59 507 31 530 39 573 16 584 19 611 6 640 20V72Z"/>
  <path fill="#f9fff7" opacity=".77" d="M0 33Q47 27 99 43T247 49Q184 70 78 47L0 50ZM371 53Q448 29 528 46T640 31V45Q580 59 514 46T371 53Z"/>
  <path fill="#61b5a5" opacity=".66" d="M0 32 33 43 50 42 126 65 172 59 267 72H0ZM431 72 486 61 507 64 562 41 571 44 602 30 640 45V72Z"/>
  <path fill="#f4fff7" d="M0 54Q53 51 115 65Q134 66 165 64Q225 53 311 66Q394 73 461 57Q478 54 512 61Q535 68 564 60Q605 48 640 57V72H0Z"/>
  <g class="swallows" fill="#35766f">
    <path d="M154 21q7-3 13 3 4-9 15-10-10 4-13 14l-3 1q-5-7-12-8M192 31q5-1 10 3 2-6 10-8-8 5-9 12-6-6-11-7"/>
    <path d="M465 20q5-2 10 3 3-7 12-9-7 3-11 12-6-5-11-6"/>
  </g>
</svg>`

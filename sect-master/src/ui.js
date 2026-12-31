import { identity } from './lineage.js'

export const face = (id) => {
  const i = identity(id).portrait
  return `<span class="face" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></span>`
}

export const button = (act, label, style = '', disabled = false) =>
  `<button type="button" data-act="${act}" class="${style}" ${disabled ? 'disabled' : ''}>${label}</button>`

// Inset each sprite by one percent so the neighbouring illustration cannot bleed into the frame.
export function panel(i, columns, rows) {
  const offset = (n, count) => (n * 102 + 1) / (count * 1.02 - 1)
  return `background-size:${columns * 102}% ${rows * 102}%;background-position:${offset(i % columns, columns)}% ${offset(Math.floor(i / columns), rows)}%`
}

import { v4 as v, ui as t, journeyText as x, tier, item } from './copy.js'
import { estateKeys, estateFee } from './lineage.js'
import { button, panel } from './ui.js'
import { icon } from './icons.js'
import { forgeLink } from './studio.js'
import { tripLink } from './journeys.js'

// The positions mark the feet of the buildings, on the same plane as the old signs.
// Keep the practice court and the four walking paths clear.
const foundations = {
  forge: [66, 36],
  ward: [59, 71],
  cave: [91, 64],
  beast: [34.8, 57.5],
  shrine: [37.5, 34],
  array: [44, 76],
}
export const estateArt = (k) =>
  `<span class="estate-art" aria-hidden="true" style="${panel(estateKeys.indexOf(k), 3, 2)}"></span>`

export function mapEstates(s, latest) {
  return estateKeys
    .filter((k) => s.estates[k] > 0)
    .map((k) => {
      const [x, y] = foundations[k]
      const name = v.estate[k][0]
      const level = s.estates[k]
      return `<button type="button" class="estate-pin${latest === k ? ' new-estate' : ''}" data-act="estateView:${k}"
       style="left:${x}%;top:${y}%" aria-label="${name} ${tier(level)}">
       ${estateArt(k)}<span class="estate-plaque">${name}<small>${level}</small></span></button>`
    })
    .join('')
}
export function estateAction(s, k) {
  const level = s.estates[k],
    fee = estateFee(s, k)
  const price = `<span class="cost${s.jade < fee ? ' poor' : ''}">${icon('jade')}${fee}</span>`
  return button(
    'estate:' + k,
    level === 5 ? t.top : (level ? t.upgrade : x.newEstate) + price,
    level ? '' : 'primary',
    level === 5 || s.jade < fee
  )
}

export function workshopList(s) {
  return (
    `<div class="line"><b>${x.newSite(estateKeys.filter((k) => s.estates[k]).length)}</b></div>
  <small>${x.locateHint}</small>` +
    estateKeys
      .map((k) => {
        const [name, tip] = v.estate[k],
          level = s.estates[k]
        const art = level
          ? `<button class="estate-mini" data-act="estateView:${k}" aria-label="${x.openEstate(name)}">${estateArt(k)}</button>`
          : estateArt(k)
        return `<div class="row estate-row${level ? '' : ' blueprint'}">${art}
      <span class="grow"><b>${name} · ${level ? tier(level) : v.notBuilt}</b>
      <small>${tip}</small>${level ? button('locate:' + k, x.locate, 'location-link') : ''}</span>
      ${estateAction(s, k)}</div>`
      })
      .join('')
  )
}

export function petOptions(s) {
  return `<div class="line pet-options"><b>${v.pet(s.beast)}</b><small>${item.ore} ${s.ore}</small>${button('pet', v.trainPet, 'primary', s.estates.beast <= s.beast || s.ore < 2 || s.herb < 60)}</div><p>${v.petTip}</p>`
}

export function estateSheet(s, d, k) {
  const level = s.estates[k]
  const effect = x.effects[k](level, k === 'beast' ? s.beast : s.generation - 1)
  const header = `<div class="estate-hero">${estateArt(k)}
    <div><small>${tier(level)} · ${x.benefit}</small><h3>${effect}</h3><p>${v.estate[k][1]}</p></div></div>`
  let tools
  switch (k) {
    case 'forge':
      tools = forgeLink(d) + tripLink(s)
      break
    case 'beast':
      tools = petOptions(s) + button('outings:ore', x.quarry(x.sites.ore, item.ore))
      break
    case 'ward':
      tools = button('world', v.atlas, 'primary')
      break
    case 'shrine':
      tools = button('legacy', v.chronicle, 'primary')
      break
    case 'cave':
      tools = button('roster', t.status, 'primary') + button('time', v.time)
      break
    case 'array':
      tools = button('tactics', v.troops, 'primary') + button('journey', t.journey)
      break
  }
  return (
    header +
    `<div class="line">${button('locate:' + k, x.locate)}${estateAction(s, k)}</div><hr><div class="estate-use">${tools}</div>`
  )
}

import sharp from 'sharp'
import { build } from 'esbuild'
import { buildGame } from '../tools/build-game.mjs'
import { page, escapeHTML } from './src/copy.js'

await buildGame({
  build,
  styles: ['style', 'era', 'studio', 'journeys'],
  page,
  escapeHTML,
  texture: (file) => {
    const image = sharp(file)
    if (file.endsWith('crane.webp')) image.resize({ width: 320, withoutEnlargement: true })
    return image.webp({ quality: 94, effort: 6 }).toBuffer()
  },
})

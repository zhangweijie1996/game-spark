import sharp from 'sharp'
import { build } from 'esbuild'
import { buildGame } from '../tools/build-game.mjs'
import { page, escapeHTML } from './src/copy.js'

await buildGame({
  build,
  styles: ['style', 'era'],
  page,
  escapeHTML,
  texture: (file) => sharp(file).webp({ quality: 94, effort: 6 }).toBuffer(),
})

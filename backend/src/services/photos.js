// Photos that owners upload for their dishes. They are files in data/uploads, and the database keeps only their names.
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { config } from '../config.js'
import { listPhotoNames } from '../db/dishes.js'
import { clock } from '../lib/clock.js'
import { AppError } from '../lib/errors.js'
import { newToken } from '../lib/tokens.js'

export const uploads = join(config.dataDir, 'uploads')
const DAY = 24 * 60 * 60 * 1000

// The first bytes say what a file really is. Its name and type can lie. SVG is not here, because it can hold scripts.
const kinds = [
  ['webp', (file) => file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP'],
  ['jpg', (file) => file.toString('hex', 0, 3) === 'ffd8ff'],
  ['png', (file) => file.toString('hex', 0, 8) === '89504e470d0a1a0a'],
]

/** The number of the kitchen is part of the name, so nobody can use a photo of someone else. */
const startOf = (kitchen) => `upload-${kitchen.id}-`
export const isOwnUpload = (kitchen, name) => name.startsWith(startOf(kitchen)) && existsSync(join(uploads, name))

/** Photos that no dish uses any more. A new one gets a day, because its form may still be open. */
function deleteUnused(kitchen) {
  const used = new Set(listPhotoNames(kitchen.id))
  for (const name of readdirSync(uploads).filter((file) => file.startsWith(startOf(kitchen)) && !used.has(file))) {
    if (statSync(join(uploads, name)).mtimeMs < clock.now().getTime() - DAY) rmSync(join(uploads, name))
  }
}

export function savePhoto(kitchen, file) {
  const kind = Buffer.isBuffer(file) && kinds.find(([, fits]) => fits(file))
  if (!kind) throw new AppError(400, 'NOT_A_PHOTO', 'Choose a photo in the format JPG, PNG or WebP.')
  mkdirSync(uploads, { recursive: true })
  deleteUnused(kitchen)
  const name = `${startOf(kitchen)}${newToken()}.${kind[0]}`
  writeFileSync(join(uploads, name), file)
  return name
}

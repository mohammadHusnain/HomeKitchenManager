import { createHash, randomBytes } from 'node:crypto'

/** A secret text that nobody can guess: 256 random bits. */
export const newToken = () => randomBytes(32).toString('base64url')

/** Only this is saved. Whoever reads the database cannot turn it back into the token. */
export const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex')

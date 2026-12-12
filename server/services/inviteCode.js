import { randomInt } from 'node:crypto'

// No 0/O or 1/I/L, so a code read out loud or copied from a screen isn't ambiguous.
export const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const INVITE_LENGTH = 6

export const generateInviteCode = () =>
  Array.from({ length: INVITE_LENGTH }, () => INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)]).join('')

/** Codes people type in: letters and digits only, any case. */
export const normaliseInviteCode = (value) => {
  const code = String(value ?? '').trim().toUpperCase()
  return /^[A-Z0-9]{4,12}$/.test(code) ? code : null
}

/** A code no other class uses. `exists(code)` -> Promise<boolean>. */
export async function createUniqueInviteCode(exists, tries = 8) {
  for (let i = 0; i < tries; i += 1) {
    const code = generateInviteCode()
    if (!(await exists(code))) return code
  }
  throw new Error('Could not generate a unique invite code')
}

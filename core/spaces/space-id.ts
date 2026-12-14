// The id of a space (RFC 0020 §1): a named partition of the machine. Pure.
export const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/
export const RESERVED_SPACE_IDS = ['machine', 'all', 'any', 'spaces', 'charts', 'member'] as const
export const DEFAULT_SPACE = 'default'

/** True when `id` may name a space: the grammar, no `--`, no trailing `-`, not a reserved word. */
export function isSpaceId(id: unknown): id is string {
  return typeof id === 'string' && SPACE_ID.test(id) && !id.includes('--') && !id.endsWith('-')
    && !(RESERVED_SPACE_IDS as readonly string[]).includes(id)
}

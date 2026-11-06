import { describe, expect, it } from 'vitest'

import { safeReturnPath } from './auth-navigation'

describe('auth return paths', () => {
  it.each([
    undefined,
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\n/evil.example',
  ])('rejects unsafe return destinations: %s', (value) => {
    expect(safeReturnPath(value)).toBe('/roadmaps')
  })
  it('preserves local paths and queries', () => {
    expect(safeReturnPath('/roadmaps/frontend?view=mine')).toBe(
      '/roadmaps/frontend?view=mine',
    )
  })
})

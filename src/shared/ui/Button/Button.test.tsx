import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import Button from './Button'

/**
 * Walk every CSSStyleRule on the active document whose selector targets
 * `:disabled` and aggregate their declarations. styled-components v6
 * injects rules into document.styleSheets at runtime; this is the only
 * way to inspect the actual generated CSS in a jsdom test.
 */
const collectDisabledDeclarations = (): Map<string, string> => {
  const out = new Map<string, string>()
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSStyleRule)) continue
      if (!rule.selectorText.includes(':disabled')) continue
      // Skip :not(:disabled) — only the strict `:disabled` rule is the one
      // that overrides the variant color.
      if (rule.selectorText.includes(':not(:disabled)')) continue
      for (const decl of Array.from(rule.style)) {
        out.set(decl, rule.style.getPropertyValue(decl))
      }
    }
  }
  return out
}

describe('Button - disabled state preserves variant color', () => {
  afterEach(cleanup)

  // The contract (per F-12 of the audit + 2026-06-10 manual-test bug 3):
  // the `&:disabled` rule must not declare `background-color` or `color`,
  // so the variant's color cascades through. If a future change re-adds
  // these properties to the disabled rule, every variant below will fail
  // and the regression is caught.
  const NON_DEFAULT_VARIANTS = ['primary', 'info', 'success', 'warning', 'danger'] as const

  for (const variant of NON_DEFAULT_VARIANTS) {
    it(`does not set background-color or color in the :disabled rule for $variant="${variant}"`, () => {
      render(
        <ThemeProvider theme={lightTheme}>
          <Button $variant={variant} disabled>
            {variant}
          </Button>
        </ThemeProvider>
      )

      const disabled = collectDisabledDeclarations()
      expect(disabled.has('background-color')).toBe(false)
      expect(disabled.has('color')).toBe(false)
    })
  }

  it('still signals disabled-ness with cursor, opacity, and no shadow', () => {
    render(
      <ThemeProvider theme={lightTheme}>
        <Button $variant="danger" disabled>
          Remove
        </Button>
      </ThemeProvider>
    )

    const disabled = collectDisabledDeclarations()
    expect(disabled.get('cursor')).toBe('not-allowed')
    expect(disabled.get('box-shadow')).toBe('none')
    // Opacity must be present and below 1 so the button reads as disabled.
    const opacity = parseFloat(disabled.get('opacity') ?? '1')
    expect(opacity).toBeGreaterThan(0)
    expect(opacity).toBeLessThan(1)
  })
})

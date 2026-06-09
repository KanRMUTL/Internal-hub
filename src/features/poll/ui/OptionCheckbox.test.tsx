import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import { OptionCheckbox } from './OptionCheckbox'
import type { PollOption } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>)

const opt: PollOption = { id: 'o1', label: 'Yes' }

describe('OptionCheckbox', () => {
  it('renders the option label', () => {
    wrap(<OptionCheckbox option={opt} isChecked={false} isDisabled={false} onToggle={vi.fn()} />)
    expect(screen.getByText('Yes')).toBeInTheDocument()
  })

  it('renders a native checkbox with the right checked state', () => {
    wrap(<OptionCheckbox option={opt} isChecked={true} isDisabled={false} onToggle={vi.fn()} />)
    const cb = screen.getByRole('checkbox', { name: 'Yes' }) as HTMLInputElement
    expect(cb.checked).toBe(true)
  })

  it('calls onToggle when the checkbox is clicked', () => {
    const onToggle = vi.fn()
    wrap(<OptionCheckbox option={opt} isChecked={false} isDisabled={false} onToggle={onToggle} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Yes' }))
    expect(onToggle).toHaveBeenCalledWith('o1')
  })

  it('does not call onToggle when disabled', () => {
    const onToggle = vi.fn()
    wrap(<OptionCheckbox option={opt} isChecked={false} isDisabled={true} onToggle={onToggle} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Yes' }))
    expect(onToggle).not.toHaveBeenCalled()
  })
})

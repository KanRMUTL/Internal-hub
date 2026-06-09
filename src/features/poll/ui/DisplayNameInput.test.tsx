import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import { DisplayNameInput } from './DisplayNameInput'

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>)

describe('DisplayNameInput', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders an input with the right accessible name', () => {
    wrap(<DisplayNameInput value="" onChange={vi.fn()} />)
    expect(screen.getByLabelText(/display name/i)).toBeInTheDocument()
  })

  it('pre-fills from localStorage on mount', () => {
    localStorage.setItem('internal-hub/polls/displayName', 'Alice')
    wrap(<DisplayNameInput value="" onChange={vi.fn()} />)
    expect(screen.getByLabelText(/display name/i)).toHaveValue('Alice')
  })

  it('reflects the value prop', () => {
    wrap(<DisplayNameInput value="Bob" onChange={vi.fn()} />)
    expect(screen.getByLabelText(/display name/i)).toHaveValue('Bob')
  })

  it('calls onChange with the trimmed value when the input changes', () => {
    const onChange = vi.fn()
    wrap(<DisplayNameInput value="" onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: '  Cara  ' } })
    expect(onChange).toHaveBeenCalledWith('Cara')
  })
})

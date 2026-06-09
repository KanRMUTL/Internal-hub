import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { lightTheme } from 'shared/styles'
import { VoterSelector } from './VoterSelector'
import type { PollVoter } from '../model/pollTypes'

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={lightTheme}>{ui}</ThemeProvider>)

const voters: PollVoter[] = [
  { id: 'v1', name: 'Alice', color: 'hsl(0 50% 80%)' },
  { id: 'v2', name: 'Bob', color: 'hsl(120 50% 80%)' },
]

describe('VoterSelector', () => {
  it('renders the voters as options plus a default empty choice', () => {
    wrap(<VoterSelector voters={voters} activeVoterId={null} onChange={vi.fn()} id="voter" />)
    expect(screen.getByRole('option', { name: 'Alice' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Bob' })).toBeInTheDocument()
  })

  it('reflects the active voter id in the select value', () => {
    wrap(<VoterSelector voters={voters} activeVoterId="v2" onChange={vi.fn()} id="voter" />)
    const sel = screen.getByLabelText('Voting as') as HTMLSelectElement
    expect(sel.value).toBe('v2')
  })

  it('calls onChange with the new voter id on selection', () => {
    const onChange = vi.fn()
    wrap(<VoterSelector voters={voters} activeVoterId="v1" onChange={onChange} id="voter" />)
    fireEvent.change(screen.getByLabelText('Voting as'), { target: { value: 'v2' } })
    expect(onChange).toHaveBeenCalledWith('v2')
  })
})

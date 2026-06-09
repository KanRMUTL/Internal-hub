import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { CreatePollForm } from './CreatePollForm'
import * as useCreatePollMod from '../hooks/useCreatePoll'

const wrap = (ui: React.ReactNode) =>
  render(<ThemeProvider theme={lightTheme}><MemoryRouter>{ui}</MemoryRouter></ThemeProvider>)

describe('CreatePollForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(useCreatePollMod, 'useCreatePoll').mockReturnValue({
      createPoll: vi.fn().mockResolvedValue('new-id'),
      isCreating: false,
      error: null,
    })
  })

  it('starts with 2 empty option rows', () => {
    wrap(<CreatePollForm />)
    const optInputs = screen.getAllByLabelText(/^Option \d+$/)
    expect(optInputs.length).toBe(2)
  })

  it('can add up to 5 options', () => {
    wrap(<CreatePollForm />)
    const add = screen.getByRole('button', { name: /Add option/ })
    fireEvent.click(add)
    fireEvent.click(add)
    fireEvent.click(add)
    expect(screen.getAllByLabelText(/^Option \d+$/).length).toBe(5)
    expect(add).toBeDisabled()
  })

  it('renders Remove buttons with the danger variant (smoke test for now)', () => {
    wrap(<CreatePollForm />)
    const remove = screen.getAllByRole('button', { name: /Remove option/ })[0]
    expect(remove).toBeInTheDocument()
  })

  it('renders 4 visibility radio cards (live, after-vote, hidden, after-close)', () => {
    wrap(<CreatePollForm />)
    expect(screen.getByRole('radio', { name: /live/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /after vote/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /hidden/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /after close/i })).toBeInTheDocument()
  })

  it('disables the "Show who voted" checkbox when visibility=hidden', () => {
    wrap(<CreatePollForm />)
    const hiddenRadio = screen.getByRole('radio', { name: /hidden/i })
    fireEvent.click(hiddenRadio)
    const showVoters = screen.getByRole('checkbox', { name: /show who voted/i }) as HTMLInputElement
    expect(showVoters.disabled).toBe(true)
  })

  it('shows the Start section with 2 modes (immediate, scheduled)', () => {
    wrap(<CreatePollForm />)
    expect(screen.getByRole('radio', { name: /vote inmediatamente/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /schedule for/i })).toBeInTheDocument()
  })

  it('shows the End section with 2 modes (duration, specific date)', () => {
    wrap(<CreatePollForm />)
    expect(screen.getByRole('radio', { name: /after \d+ days/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /on a specific date/i })).toBeInTheDocument()
  })

  it('shows a validation error when the question is empty', () => {
    wrap(<CreatePollForm />)
    fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
    expect(screen.getByText(/Question is required/)).toBeInTheDocument()
  })

  it('calls createPoll on valid submit', () => {
    const createPoll = vi.fn().mockResolvedValue('abc')
    vi.spyOn(useCreatePollMod, 'useCreatePoll').mockReturnValue({
      createPoll, isCreating: false, error: null,
    })
    wrap(<CreatePollForm onCreated={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'Pick a color' } })
    const opts = screen.getAllByLabelText(/^Option \d+$/)
    fireEvent.change(opts[0], { target: { value: 'Red' } })
    fireEvent.change(opts[1], { target: { value: 'Blue' } })
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Alice' } })
    fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
    expect(createPoll).toHaveBeenCalled()
  })
})

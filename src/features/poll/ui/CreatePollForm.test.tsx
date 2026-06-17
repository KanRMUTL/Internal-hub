import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { MemoryRouter } from 'react-router-dom'
import { lightTheme } from 'shared/styles'
import { CreatePollForm } from './CreatePollForm'
import * as useCreatePollMod from '../hooks/useCreatePoll'

const wrap = (ui: React.ReactNode) =>
  render(<ThemeProvider theme={lightTheme}><MemoryRouter>{ui}</MemoryRouter></ThemeProvider>)

const fillStep1AndContinue = () => {
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'Test poll' } })
  const opts = screen.getAllByLabelText(/^Option \d+$/)
  fireEvent.change(opts[0], { target: { value: 'A' } })
  fireEvent.change(opts[1], { target: { value: 'B' } })
  fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
}

describe('CreatePollForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(useCreatePollMod, 'useCreatePoll').mockReturnValue({
      createPoll: vi.fn().mockResolvedValue('new-id'),
      isCreating: false,
      error: null,
    })
  })

  it('shows a 3-step stepper with Question, Settings, Creator', () => {
    wrap(<CreatePollForm />)
    expect(screen.getByRole('progressbar', { name: /Step 1 of 3: Question/ })).toBeInTheDocument()
    expect(screen.getByText('Question', { selector: 'li' })).toBeInTheDocument()
    expect(screen.getByText('Settings', { selector: 'li' })).toBeInTheDocument()
    expect(screen.getByText('Creator', { selector: 'li' })).toBeInTheDocument()
  })

  it('hides Back on the first step', () => {
    wrap(<CreatePollForm />)
    expect(screen.queryByRole('button', { name: /Back/ })).not.toBeInTheDocument()
  })

  describe('Step 1 — Question', () => {
    it('starts with 2 empty option rows', () => {
      wrap(<CreatePollForm />)
      const optInputs = screen.getAllByLabelText(/^Option \d+$/)
      expect(optInputs.length).toBe(2)
    })

    it('can add options up to the limit', () => {
      wrap(<CreatePollForm />)
      fireEvent.click(screen.getByRole('button', { name: /Add option/ }))
      fireEvent.click(screen.getByRole('button', { name: /Add option/ }))
      fireEvent.click(screen.getByRole('button', { name: /Add option/ }))
      expect(screen.getAllByLabelText(/^Option \d+$/).length).toBe(5)
    })

    it('renders Remove buttons with the danger variant (smoke test for now)', () => {
      wrap(<CreatePollForm />)
      const remove = screen.getAllByRole('button', { name: /Remove option/ })[0]
      expect(remove).toBeInTheDocument()
    })

    it('shows a validation error when the question is empty', () => {
      wrap(<CreatePollForm />)
      fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
      expect(screen.getByText(/Add a question before continuing/)).toBeInTheDocument()
    })

    it('advances to step 2 when step 1 is valid', () => {
      wrap(<CreatePollForm />)
      fillStep1AndContinue()
      expect(screen.getByRole('progressbar', { name: /Step 2 of 3: Settings/ })).toBeInTheDocument()
    })
  })

  describe('Step 2 — Settings', () => {
    beforeEach(() => {
      wrap(<CreatePollForm />)
      fillStep1AndContinue()
    })

    it('renders 4 visibility radio cards (live, after-vote, hidden, after-close)', () => {
      expect(screen.getByRole('radio', { name: /live/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /after vote/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /hidden/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /after close/i })).toBeInTheDocument()
    })

    it('disables the "Show who voted" checkbox when visibility=hidden', () => {
      const hiddenRadio = screen.getByRole('radio', { name: /hidden/i })
      fireEvent.click(hiddenRadio)
      const showVoters = screen.getByRole('checkbox', { name: /show who voted/i }) as HTMLInputElement
      expect(showVoters.disabled).toBe(true)
    })

    it('shows the Start section with 2 modes (immediate, scheduled)', () => {
      expect(screen.getByRole('radio', { name: /start now/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /schedule for/i })).toBeInTheDocument()
    })

    it('shows the End section with 2 modes (duration, specific date)', () => {
      expect(screen.getByRole('radio', { name: /after \d+ days/i })).toBeInTheDocument()
      expect(screen.getByRole('radio', { name: /on a specific date/i })).toBeInTheDocument()
    })

    it('goes back to step 1 when Back is clicked', () => {
      fireEvent.click(screen.getByRole('button', { name: /Back/ }))
      expect(screen.getByRole('progressbar', { name: /Step 1 of 3: Question/ })).toBeInTheDocument()
    })
  })

  describe('Step 3 — Creator', () => {
    beforeEach(() => {
      wrap(<CreatePollForm />)
      fillStep1AndContinue()
      fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
    })

    it('shows the Your name field and Create poll button', () => {
      expect(screen.getByLabelText('Your name')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Create poll/ })).toBeInTheDocument()
    })

    it('shows a validation error when the name is empty', () => {
      fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
      expect(screen.getByText(/Add your name to continue/)).toBeInTheDocument()
    })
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
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
    fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Alice' } })
    fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
    expect(createPoll).toHaveBeenCalled()
  })
})

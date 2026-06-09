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
    const optInputs = screen.getAllByLabelText(/Option/)
    expect(optInputs.length).toBe(2)
  })

  it('can add up to 5 options', () => {
    wrap(<CreatePollForm />)
    const add = screen.getByRole('button', { name: /Add option/ })
    fireEvent.click(add)
    fireEvent.click(add)
    fireEvent.click(add)
    expect(screen.getAllByLabelText(/Option/).length).toBe(5)
    expect(add).toBeDisabled()
  })

  it('cannot remove below 2 options', () => {
    wrap(<CreatePollForm />)
    expect(screen.queryAllByRole('button', { name: /Remove option/ }).length).toBe(0)
  })

  it('shows a validation error when the question is empty', () => {
    wrap(<CreatePollForm />)
    fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
    expect(screen.getByText(/Question is required/)).toBeInTheDocument()
  })

  it('calls createPoll on valid submit', () => {
    const createPoll = vi.fn().mockResolvedValue('abc')
    vi.spyOn(useCreatePollMod, 'useCreatePoll').mockReturnValue({
      createPoll,
      isCreating: false,
      error: null,
    })
    wrap(<CreatePollForm onCreated={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/Question/), { target: { value: 'Pick a color' } })
    const opts = screen.getAllByLabelText(/^Option \d+$/)
    fireEvent.change(opts[0], { target: { value: 'Red' } })
    fireEvent.change(opts[1], { target: { value: 'Blue' } })
    const voters = screen.getAllByLabelText(/^Voter \d+$/)
    fireEvent.change(voters[0], { target: { value: 'Alice' } })
    fireEvent.change(voters[1], { target: { value: 'Bob' } })
    fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Alice' } })
    fireEvent.click(screen.getByRole('button', { name: /Create poll/ }))
    expect(createPoll).toHaveBeenCalled()
  })
})

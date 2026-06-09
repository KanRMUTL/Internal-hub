import { useState, useCallback } from 'react'
import styled from 'styled-components'
import { useNavigate } from 'react-router-dom'
import { Button, Input, FlashAlert } from 'shared/ui'
import { useCreatePoll } from '../hooks'
import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  MAX_QUESTION_LENGTH,
  POLL_DURATION_DEFAULT_HOURS,
} from '../config/pollConstants'
import { memberAvatarBackground } from 'entities/member'
import type {
  PollOption,
  PollVoter,
  PollVisibility,
  CreatePollInput,
} from '../model/pollTypes'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
  max-width: 720px;
`

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

const HelpText = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.danger};
`

const Counter = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  font-variant-numeric: tabular-nums;
`

const Repeater = styled.ul`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  margin: 0;
  padding: 0;
  list-style: none;
`

const RepeaterRow = styled.li`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: ${({ theme }) => theme.spacing.sm};
  align-items: center;
`

const VisibilityGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.sm};
`

const VisibilityCard = styled.label<{ $selected: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.md};
  border: 1px solid
    ${({ theme, $selected }) => ($selected ? theme.colors.interactive : theme.colors.grey[200])};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  background: ${({ theme, $selected }) => ($selected ? theme.colors.hover : theme.background.surface)};
  cursor: pointer;
`

interface CreatePollFormProps {
  onCreated?: (id: string) => void
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

export const CreatePollForm = ({ onCreated }: CreatePollFormProps = {}) => {
  const navigate = useNavigate()
  const { createPoll, isCreating, error } = useCreatePoll()

  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<PollOption[]>([
    { id: newId(), label: '' },
    { id: newId(), label: '' },
  ])
  const [voters, setVoters] = useState<PollVoter[]>([
    { id: newId(), name: '', color: 'hsl(0 50% 80%)' },
    { id: newId(), name: '', color: 'hsl(120 50% 80%)' },
  ])
  const [visibility, setVisibility] = useState<PollVisibility>('transparent')
  const [durationHours, setDurationHours] = useState<number>(POLL_DURATION_DEFAULT_HOURS)
  const [creatorName, setCreatorName] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const addOption = () =>
    options.length < MAX_OPTIONS &&
    setOptions((o) => [...o, { id: newId(), label: '' }])
  const removeOption = (id: string) =>
    options.length > MIN_OPTIONS && setOptions((o) => o.filter((x) => x.id !== id))
  const updateOption = (id: string, label: string) =>
    setOptions((o) => o.map((x) => (x.id === id ? { ...x, label } : x)))

  const addVoter = () =>
    setVoters((v) => [...v, { id: newId(), name: '', color: memberAvatarBackground('') }])
  const removeVoter = (id: string) =>
    voters.length > 2 && setVoters((v) => v.filter((x) => x.id !== id))
  const updateVoter = (id: string, name: string) =>
    setVoters((v) =>
      v.map((x) => (x.id === id ? { ...x, name, color: memberAvatarBackground(name) } : x))
    )

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setValidationError(null)
      const trimmedQ = question.trim()
      const cleanOptions = options
        .map((o) => ({ ...o, label: o.label.trim() }))
        .filter((o) => o.label.length > 0)
      const cleanVoters = voters
        .map((v) => ({ ...v, name: v.name.trim() }))
        .filter((v) => v.name.length > 0)
      if (trimmedQ.length === 0) return setValidationError('Question is required')
      if (trimmedQ.length > MAX_QUESTION_LENGTH)
        return setValidationError(`Question is too long (max ${MAX_QUESTION_LENGTH})`)
      if (cleanOptions.length < MIN_OPTIONS)
        return setValidationError(`Add at least ${MIN_OPTIONS} options`)
      if (cleanVoters.length < 2) return setValidationError('Add at least 2 voters')
      if (!creatorName.trim()) return setValidationError('Your name is required')

      const start = new Date()
      const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000)
      const input: CreatePollInput = {
        question: trimmedQ,
        options: cleanOptions,
        voters: cleanVoters,
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        visibility,
        createdBy: creatorName.trim(),
      }
      try {
        const id = await createPoll(input)
        try {
          localStorage.setItem('internal-hub/polls/lastCreator', creatorName.trim())
        } catch {
          /* private mode */
        }
        if (onCreated) onCreated(id)
        else navigate(`/polls/${id}`)
      } catch {
        /* error surfaced via hook state */
      }
    },
    [
      question,
      options,
      voters,
      visibility,
      durationHours,
      creatorName,
      createPoll,
      navigate,
      onCreated,
    ]
  )

  return (
    <Form onSubmit={handleSubmit} aria-label="Create poll form">
      <Field>
        <Label htmlFor="q">Question</Label>
        <Input
          id="q"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Which design variant should we ship?"
          autoFocus
          aria-describedby="q-counter"
        />
        <Counter id="q-counter">
          {question.length} / {MAX_QUESTION_LENGTH}
        </Counter>
      </Field>

      <Field>
        <Label>Options</Label>
        <Repeater aria-label="Poll options">
          {options.map((o, i) => (
            <RepeaterRow key={o.id}>
              <Input
                aria-label={`Option ${i + 1}`}
                value={o.label}
                onChange={(e) => updateOption(o.id, e.target.value)}
                placeholder={`Option ${i + 1}`}
              />
              {options.length > MIN_OPTIONS && (
                <Button
                  type="button"
                  $variant="secondary"
                  onClick={() => removeOption(o.id)}
                  aria-label={`Remove option ${i + 1}`}
                >
                  Remove
                </Button>
              )}
            </RepeaterRow>
          ))}
        </Repeater>
        <Button
          type="button"
          $variant="secondary"
          onClick={addOption}
          disabled={options.length >= MAX_OPTIONS}
        >
          + Add option
        </Button>
      </Field>

      <Field>
        <Label>Voters</Label>
        <Repeater aria-label="Voters">
          {voters.map((v, i) => (
            <RepeaterRow key={v.id}>
              <Input
                aria-label={`Voter ${i + 1}`}
                value={v.name}
                onChange={(e) => updateVoter(v.id, e.target.value)}
                placeholder="Voter name"
              />
              {voters.length > 2 && (
                <Button
                  type="button"
                  $variant="secondary"
                  onClick={() => removeVoter(v.id)}
                  aria-label={`Remove voter ${i + 1}`}
                >
                  Remove
                </Button>
              )}
            </RepeaterRow>
          ))}
        </Repeater>
        <Button type="button" $variant="secondary" onClick={addVoter}>
          + Add voter
        </Button>
      </Field>

      <Field>
        <Label>Visibility</Label>
        <VisibilityGrid role="radiogroup" aria-label="Poll visibility">
          <VisibilityCard $selected={visibility === 'transparent'}>
            <input
              type="radio"
              name="vis"
              value="transparent"
              checked={visibility === 'transparent'}
              onChange={() => setVisibility('transparent')}
            />
            <strong>Transparent</strong>
            <span>Everyone sees who voted for what.</span>
          </VisibilityCard>
          <VisibilityCard $selected={visibility === 'anonymous'}>
            <input
              type="radio"
              name="vis"
              value="anonymous"
              checked={visibility === 'anonymous'}
              onChange={() => setVisibility('anonymous')}
            />
            <strong>Anonymous</strong>
            <span>Only the tallies are visible.</span>
          </VisibilityCard>
        </VisibilityGrid>
      </Field>

      <Field>
        <Label htmlFor="dur">Duration (hours)</Label>
        <Input
          id="dur"
          type="number"
          min={1}
          max={168}
          value={durationHours}
          onChange={(e) => setDurationHours(Number(e.target.value) || 1)}
        />
      </Field>

      <Field>
        <Label htmlFor="creator">Your name</Label>
        <Input
          id="creator"
          value={creatorName}
          onChange={(e) => setCreatorName(e.target.value)}
          placeholder="Shown as 'Created by …'"
        />
      </Field>

      {validationError && (
        <HelpText role="alert">{validationError}</HelpText>
      )}
      {error && (
        <FlashAlert type="danger" message={error.message} visible onClose={() => {}} />
      )}

      <Button type="submit" $variant="primary" $loading={isCreating} $loadingText="Creating…">
        Create poll
      </Button>
    </Form>
  )
}

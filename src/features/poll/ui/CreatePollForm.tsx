import { useState, useCallback } from 'react'
import styled from 'styled-components'
import { useNavigate } from 'react-router-dom'
import { Button, Input, FlashAlert } from 'shared/ui'
import { useCreatePoll } from '../hooks'
import { MAX_OPTIONS, MIN_OPTIONS, MAX_QUESTION_LENGTH } from '../config/pollConstants'
import type {
  CreatePollInput,
  PollOption,
  PollVisibility,
  PollVisibilityWhen,
  PollTiming,
  PollStartMode,
  PollEndMode,
} from '../model/pollTypes'

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xl};
`

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`

const SectionLabel = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.base};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.005em;
`

const Helper = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
`

const Counter = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.grey[500]};
  font-variant-numeric: tabular-nums;
`

const RadioCards = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.sm};
  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`

const RadioCard = styled.label<{ $selected: boolean }>`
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

const WindowCard = styled.div`
  border: 1px solid ${({ theme }) => theme.colors.grey[200]};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  padding: ${({ theme }) => theme.spacing.lg};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
`

const SubSection = styled.fieldset`
  border: 0;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`

const SubLabel = styled.legend`
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

const ErrorText = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.danger};
`

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

interface CreatePollFormProps {
  onCreated?: (id: string) => void
}

const VISIBILITY_OPTIONS: { value: PollVisibilityWhen; title: string; body: string }[] = [
  { value: 'live', title: 'Live', body: 'See results anytime, before or after voting.' },
  { value: 'after-vote', title: 'After vote', body: 'See results once you cast your vote.' },
  { value: 'hidden', title: 'Hidden', body: 'Never show results to voters.' },
  { value: 'after-close', title: 'After close', body: 'See results only when the poll closes.' },
]

const computeEnd = (start: Date, days: number, hours: number): Date =>
  new Date(start.getTime() + days * 24 * 60 * 60_000 + hours * 60 * 60_000)

export const CreatePollForm = ({ onCreated }: CreatePollFormProps = {}) => {
  const navigate = useNavigate()
  const { createPoll, isCreating, error } = useCreatePoll()

  const [question, setQuestion] = useState('')
  const [singleChoice, setSingleChoice] = useState(true)
  const [options, setOptions] = useState<PollOption[]>([
    { id: newId(), label: '' },
    { id: newId(), label: '' },
  ])
  const [visibilityWhen, setVisibilityWhen] = useState<PollVisibilityWhen>('live')
  const [showVoters, setShowVoters] = useState(true)
  const [startMode, setStartMode] = useState<PollStartMode>('immediate')
  const [scheduledStart, setScheduledStart] = useState('')
  const [endMode, setEndMode] = useState<PollEndMode>('duration')
  const [durationDays, setDurationDays] = useState(1)
  const [durationHours, setDurationHours] = useState(0)
  const [specificEnd, setSpecificEnd] = useState('')
  const [creatorName, setCreatorName] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const addOption = () =>
    options.length < MAX_OPTIONS && setOptions((o) => [...o, { id: newId(), label: '' }])
  const removeOption = (id: string) =>
    options.length > MIN_OPTIONS && setOptions((o) => o.filter((x) => x.id !== id))
  const updateOption = (id: string, label: string) =>
    setOptions((o) => o.map((x) => (x.id === id ? { ...x, label } : x)))

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setValidationError(null)
      const trimmedQ = question.trim()
      const cleanOptions = options
        .map((o) => ({ ...o, label: o.label.trim() }))
        .filter((o) => o.label.length > 0)
      if (trimmedQ.length === 0) return setValidationError('Question is required')
      if (trimmedQ.length > MAX_QUESTION_LENGTH)
        return setValidationError(`Question is too long (max ${MAX_QUESTION_LENGTH})`)
      if (cleanOptions.length < MIN_OPTIONS)
        return setValidationError(`Add at least ${MIN_OPTIONS} options`)
      if (!creatorName.trim()) return setValidationError('Your name is required')

      const now = new Date()
      let startAt: string
      if (startMode === 'immediate') {
        startAt = now.toISOString()
      } else {
        if (!scheduledStart) return setValidationError('Pick a start date and time')
        startAt = new Date(scheduledStart).toISOString()
      }

      let endAt: string
      if (endMode === 'duration') {
        const computed = computeEnd(new Date(startAt), durationDays, durationHours)
        if (computed.getTime() <= new Date(startAt).getTime() + 5 * 60_000) {
          return setValidationError('End time must be at least 5 minutes after start')
        }
        endAt = computed.toISOString()
      } else {
        if (!specificEnd) return setValidationError('Pick an end date and time')
        const parsed = new Date(specificEnd)
        if (parsed.getTime() <= new Date(startAt).getTime() + 5 * 60_000) {
          return setValidationError('End time must be at least 5 minutes after start')
        }
        endAt = parsed.toISOString()
      }

      const visibility: PollVisibility = {
        when: visibilityWhen,
        showVoters: visibilityWhen !== 'hidden' && showVoters,
      }
      const timing: PollTiming = {
        startMode,
        startAt,
        endMode,
        durationDays,
        durationHours,
        endAt,
      }

      const input: CreatePollInput = {
        question: trimmedQ,
        options: cleanOptions,
        singleChoice,
        visibility,
        timing,
        createdBy: creatorName.trim(),
      }
      try {
        const id = await createPoll(input)
        try {
          localStorage.setItem('internal-hub/polls/displayName', creatorName.trim())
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
      singleChoice,
      options,
      visibilityWhen,
      showVoters,
      startMode,
      scheduledStart,
      endMode,
      durationDays,
      durationHours,
      specificEnd,
      creatorName,
      createPoll,
      navigate,
      onCreated,
    ]
  )

  return (
    <Form onSubmit={handleSubmit} aria-label="Create poll form">
      <Section>
        <SectionLabel>Question</SectionLabel>
        <Input
          name="q"
          aria-label="Question"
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
      </Section>

      <Section>
        <SectionLabel>Choice type</SectionLabel>
        <RadioCards role="radiogroup" aria-label="Choice type">
          <RadioCard $selected={singleChoice}>
            <input
              type="radio"
              name="choice"
              value="single"
              checked={singleChoice}
              onChange={() => setSingleChoice(true)}
            />
            <strong>Single choice</strong>
            <span>Voters pick one option.</span>
          </RadioCard>
          <RadioCard $selected={!singleChoice}>
            <input
              type="radio"
              name="choice"
              value="multi"
              checked={!singleChoice}
              onChange={() => setSingleChoice(false)}
            />
            <strong>Multiple choice</strong>
            <span>Voters can pick any number of options.</span>
          </RadioCard>
        </RadioCards>
      </Section>

      <Section>
        <SectionLabel>Options</SectionLabel>
        <Repeater aria-label="Poll options">
          {options.map((o, i) => (
            <RepeaterRow key={o.id}>
              <Input
                name={`option-${i + 1}`}
                value={o.label}
                onChange={(e) => updateOption(o.id, e.target.value)}
                placeholder={`Option ${i + 1}`}
                aria-label={`Option ${i + 1}`}
              />
              <Button
                type="button"
                $variant="danger"
                onClick={() => removeOption(o.id)}
                disabled={options.length <= MIN_OPTIONS}
                aria-label={`Remove option ${i + 1}`}
              >
                Remove
              </Button>
            </RepeaterRow>
          ))}
        </Repeater>
        <div>
          <Button
            type="button"
            $variant="secondary"
            onClick={addOption}
            disabled={options.length >= MAX_OPTIONS}
          >
            + Add option
          </Button>
        </div>
      </Section>

      <Section>
        <SectionLabel>Visibility</SectionLabel>
        <RadioCards role="radiogroup" aria-label="Poll visibility">
          {VISIBILITY_OPTIONS.map((v) => (
            <RadioCard key={v.value} $selected={visibilityWhen === v.value}>
              <input
                type="radio"
                name="vis"
                value={v.value}
                checked={visibilityWhen === v.value}
                onChange={() => setVisibilityWhen(v.value)}
              />
              <strong>{v.title}</strong>
              <span>{v.body}</span>
            </RadioCard>
          ))}
        </RadioCards>
        <label>
          <input
            type="checkbox"
            checked={showVoters}
            disabled={visibilityWhen === 'hidden'}
            onChange={(e) => setShowVoters(e.target.checked)}
            aria-describedby={visibilityWhen === 'hidden' ? 'show-voters-help' : undefined}
          />
          {' '}Show who voted
        </label>
        {visibilityWhen === 'hidden' && (
          <Helper id="show-voters-help">
            Hidden polls don't show results, so showing who voted has no effect.
          </Helper>
        )}
      </Section>

      <Section>
        <SectionLabel>Voting window</SectionLabel>
        <WindowCard>
          <SubSection>
            <SubLabel>Start</SubLabel>
            <RadioCard $selected={startMode === 'immediate'}>
              <input
                type="radio"
                name="startMode"
                value="immediate"
                checked={startMode === 'immediate'}
                onChange={() => setStartMode('immediate')}
              />
              <strong>Vote inmediatamente</strong>
              <span>Poll opens as soon as it's created.</span>
            </RadioCard>
            <RadioCard $selected={startMode === 'scheduled'}>
              <input
                type="radio"
                name="startMode"
                value="scheduled"
                checked={startMode === 'scheduled'}
                onChange={() => setStartMode('scheduled')}
              />
              <strong>Schedule for</strong>
              {startMode === 'scheduled' && (
                <Input
                  name="scheduled-start"
                  type="datetime-local"
                  value={scheduledStart}
                  onChange={(e) => setScheduledStart(e.target.value)}
                  aria-label="Scheduled start"
                />
              )}
            </RadioCard>
          </SubSection>

          <SubSection>
            <SubLabel>End</SubLabel>
            <RadioCard $selected={endMode === 'duration'}>
              <input
                type="radio"
                name="endMode"
                value="duration"
                checked={endMode === 'duration'}
                onChange={() => setEndMode('duration')}
              />
              <strong>After {durationDays} days {durationHours} hours</strong>
              {endMode === 'duration' && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <Input
                    name="dur-days"
                    type="number"
                    min={0}
                    max={30}
                    value={durationDays}
                    onChange={(e) =>
                      setDurationDays(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                    }
                    aria-label="Duration days"
                    placeholder="Days"
                  />
                  <Input
                    name="dur-hours"
                    type="number"
                    min={0}
                    max={23}
                    value={durationHours}
                    onChange={(e) =>
                      setDurationHours(Math.max(0, Math.min(23, Number(e.target.value) || 0)))
                    }
                    aria-label="Duration hours"
                    placeholder="Hours"
                  />
                </div>
              )}
              <Helper>Min 5 minutes, max 30 days.</Helper>
            </RadioCard>
            <RadioCard $selected={endMode === 'specific'}>
              <input
                type="radio"
                name="endMode"
                value="specific"
                checked={endMode === 'specific'}
                onChange={() => setEndMode('specific')}
              />
              <strong>On a specific date</strong>
              {endMode === 'specific' && (
                <Input
                  name="specific-end"
                  type="datetime-local"
                  value={specificEnd}
                  onChange={(e) => setSpecificEnd(e.target.value)}
                  aria-label="Specific end"
                />
              )}
            </RadioCard>
          </SubSection>
        </WindowCard>
      </Section>

      <Section>
        <SectionLabel>Your name</SectionLabel>
        <Input
          name="creator"
          value={creatorName}
          onChange={(e) => setCreatorName(e.target.value)}
          placeholder="Shown as 'Created by …'"
          aria-label="Your name"
        />
      </Section>

      {validationError && <ErrorText role="alert">{validationError}</ErrorText>}
      {error && <FlashAlert type="danger" message={error.message} visible onClose={() => {}} />}

      <Button type="submit" $variant="primary" $loading={isCreating} $loadingText="Creating…">
        Create poll
      </Button>
    </Form>
  )
}

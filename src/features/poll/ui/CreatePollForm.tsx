import { useState, useCallback } from 'react'
import styled from 'styled-components'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageSquare,
  ListChecks,
  List,
  Eye,
  Clock,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { Button, Input, FlashAlert, Icon } from 'shared/ui'
import { Count } from 'shared/ui/Typography'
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

// ----- Form layout -----
const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xl};
`

const StepContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xl};
  animation: stepIn 220ms ${({ theme }) => theme.motion.easing.easeOut};

  @keyframes stepIn {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

// ----- Stepper chrome -----
const StepperHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`

const StepperTrack = styled.div`
  position: relative;
  height: 6px;
  background: ${({ theme }) => theme.colors.grey[200]};
  border-radius: ${({ theme }) => theme.borderRadius.none};
  overflow: hidden;
`

const StepperFill = styled.div<{ $pct: number }>`
  height: 100%;
  width: 100%;
  background: ${({ theme }) => theme.colors.interactive};
  border-radius: inherit;
  transform-origin: left center;
  transform: scaleX(${({ $pct }) => $pct / 100});
  transition: transform ${({ theme }) => theme.motion.duration.medium} ${({ theme }) => theme.motion.easing.easeOut};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const StepperLabels = styled.ol`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: ${({ theme }) => theme.spacing.xs};
  margin: 0;
  padding: 0;
  list-style: none;
`

const StepperLabel = styled.li<{ $active: boolean; $done: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.fontSizes.caption};
  font-weight: ${({ theme, $active }) => ($active ? theme.fontWeight.semibold : theme.fontWeight.normal)};
  color: ${({ theme, $active, $done }) =>
    $active ? theme.text : $done ? theme.colors.interactive : theme.colors.grey[500]};
`

const StepperNum = styled.span<{ $active: boolean; $done: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  font-size: ${({ theme }) => theme.fontSizes.micro};
  background: ${({ theme, $active, $done }) => ($active || $done ? theme.colors.interactive : theme.colors.grey[200])};
  color: ${({ theme, $active, $done }) => ($active || $done ? theme.colors.white : theme.colors.grey[500])};
  flex-shrink: 0;
`

// ----- Form sections -----
const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};

  & + & {
    border-top: 1px solid ${({ theme }) => theme.colors.grey[200]};
    padding-top: ${({ theme }) => theme.spacing.lg};
  }
`

const SectionLabel = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.005em;
  line-height: 1.2;
  text-wrap: balance;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
`

const Helper = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.grey[500]};
  margin-top: ${({ theme }) => theme.spacing.xs};
`

const RadioCards = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.sm};
  @media (max-width: 720px) {
    grid-template-columns: 1fr;
  }
`

const RadioStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`

const CheckboxSquare = styled.div`
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  border: 2px solid ${({ theme }) => theme.colors.grey[400]};
  background: ${({ theme }) => theme.background.surface};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.white};
  margin-top: 1px;
  transition:
    border-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.easeOut},
    background-color ${({ theme }) => theme.motion.duration.fast} ${({ theme }) => theme.motion.easing.easeOut};

  & svg path {
    stroke-dasharray: 24;
    stroke-dashoffset: 24;
    transition: stroke-dashoffset ${({ theme }) => theme.motion.duration.medium}
      ${({ theme }) => theme.motion.easing.easeOut};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    & svg path {
      transition: none;
    }
  }
`

const RadioCard = styled.label`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} 0;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  & > input[type='radio'] {
    position: absolute;
    opacity: 0;
    pointer-events: none;
    width: 0;
    height: 0;
  }

  & > div:last-of-type {
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing['2xs']};
    flex: 1;
    min-width: 0;
    font-weight: ${({ theme }) => theme.fontWeight.semibold};
    line-height: 1.4;

    & span {
      font-weight: ${({ theme }) => theme.fontWeight.normal};
    }
  }

  &:hover ${CheckboxSquare} {
    border-color: ${({ theme }) => theme.colors.interactive};
  }

  &:has(input:checked) ${CheckboxSquare} {
    border-color: ${({ theme }) => theme.colors.interactive};
    background: ${({ theme }) => theme.colors.interactive};
  }

  &:has(input:checked) ${CheckboxSquare} svg path {
    stroke-dashoffset: 0;
  }

  &:has(input:focus-visible) ${CheckboxSquare} {
    box-shadow: ${({ theme }) => theme.shadow.focusVisible};
  }
`

const Repeater = styled.ul`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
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

const SubGroupList = styled.div`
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
  letter-spacing: 0.05em;
  line-height: 1.2;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

const ErrorText = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.caption};
  color: ${({ theme }) => theme.colors.danger};
`

// ----- Step navigation row -----
const StepNav = styled.div`
  display: flex;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding-top: ${({ theme }) => theme.spacing.md};
  border-top: 1px solid ${({ theme }) => theme.colors.grey[200]};

  /* When the Back button is hidden (step 0), the CTA is the only child.
     Push it to the right so it stays anchored to the same edge. */
  & > button:only-child {
    margin-left: auto;
  }
`

/* Back button: teal outline. Same color as the primary CTA, different
   visual treatment so the two don't read as identical twins. The outline
   signals "secondary" while the fill signals "primary". */
const BackBtn = styled(Button)`
  background: ${({ theme }) => theme.background.surface};
  color: ${({ theme }) => theme.colors.interactive};
  border: 2px solid ${({ theme }) => theme.colors.interactive};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.hover};
    color: ${({ theme }) => theme.colors.interactive};
    border-color: ${({ theme }) => theme.colors.interactive};
  }
`

// ----- Data -----
const STEPS = [
  { id: 'question', label: 'Question' },
  { id: 'settings', label: 'Settings' },
  { id: 'creator', label: 'Creator' },
] as const

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)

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

  const [step, setStep] = useState(0)
  const [stepError, setStepError] = useState<string | null>(null)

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

  const addOption = () => options.length < MAX_OPTIONS && setOptions((o) => [...o, { id: newId(), label: '' }])
  const removeOption = (id: string) => options.length > MIN_OPTIONS && setOptions((o) => o.filter((x) => x.id !== id))
  const updateOption = (id: string, label: string) =>
    setOptions((o) => o.map((x) => (x.id === id ? { ...x, label } : x)))

  const validateStep = useCallback(
    (s: number): string | null => {
      if (s === 0) {
        if (question.trim().length === 0) return 'Add a question before continuing.'
        const filled = options.filter((o) => o.label.trim().length > 0).length
        if (filled < MIN_OPTIONS) return `Add at least ${MIN_OPTIONS} options before continuing.`
        return null
      }
      if (s === 1) {
        const startDate = startMode === 'immediate' ? new Date() : scheduledStart ? new Date(scheduledStart) : null
        if (!startDate || isNaN(startDate.getTime())) {
          return 'Pick a date and time for the poll to start.'
        }
        const endDate =
          endMode === 'duration'
            ? computeEnd(startDate, durationDays, durationHours)
            : specificEnd
              ? new Date(specificEnd)
              : null
        if (!endDate || isNaN(endDate.getTime())) {
          return 'Pick a date and time for the poll to close.'
        }
        if (endDate.getTime() <= startDate.getTime() + 5 * 60_000) {
          return 'End time must be at least 5 minutes after start.'
        }
        return null
      }
      if (s === 2) {
        if (!creatorName.trim()) return 'Add your name to continue.'
        return null
      }
      return null
    },
    [question, options, startMode, scheduledStart, endMode, durationDays, durationHours, specificEnd, creatorName]
  )

  const goBack = () => {
    setStepError(null)
    setStep((s) => Math.max(0, s - 1))
  }

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setStepError(null)
      if (step < STEPS.length - 1) {
        const err = validateStep(step)
        if (err) return setStepError(err)
        setStep((s) => s + 1)
        return
      }
      // Final step: build the poll input and submit.
      const finalErr = validateStep(2)
      if (finalErr) return setStepError(finalErr)

      const trimmedQ = question.trim()
      const cleanOptions = options.map((o) => ({ ...o, label: o.label.trim() })).filter((o) => o.label.length > 0)
      const startAt = (startMode === 'immediate' ? new Date() : new Date(scheduledStart)).toISOString()
      const endAt = (
        endMode === 'duration' ? computeEnd(new Date(startAt), durationDays, durationHours) : new Date(specificEnd)
      ).toISOString()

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
      step,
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
      validateStep,
    ]
  )

  const onLastStep = step === STEPS.length - 1

  return (
    <Form onSubmit={handleSubmit} aria-label="Create poll form">
      <StepperHeader>
        <StepperTrack
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step].label}`}
        >
          <StepperFill $pct={((step + 1) / STEPS.length) * 100} />
        </StepperTrack>
        <StepperLabels>
          {STEPS.map((s, i) => {
            const done = i < step
            const active = i === step
            return (
              <StepperLabel key={s.id} $active={active} $done={done} aria-current={active ? 'step' : undefined}>
                <StepperNum $active={active} $done={done} aria-hidden="true">
                  {done ? '✓' : i + 1}
                </StepperNum>
                {s.label}
              </StepperLabel>
            )
          })}
        </StepperLabels>
      </StepperHeader>

      <StepContent key={step}>
        {step === 0 && (
          <>
            <Section>
              <SectionLabel>
                <Icon icon={MessageSquare} $size="md" aria-hidden="true" />
                Question
              </SectionLabel>
              <Input
                name="q"
                aria-label="Question"
                aria-required="true"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={MAX_QUESTION_LENGTH}
                placeholder="Which design variant should we ship?"
                autoFocus
                aria-describedby="q-counter"
              />
              <Count id="q-counter">
                {question.length} / {MAX_QUESTION_LENGTH}
              </Count>
            </Section>

            <Section>
              <SectionLabel>
                <Icon icon={ListChecks} $size="md" aria-hidden="true" />
                Choice type
              </SectionLabel>
              <RadioCards role="radiogroup" aria-label="Choice type">
                <RadioCard>
                  <input
                    type="radio"
                    name="choice"
                    value="single"
                    checked={singleChoice}
                    onChange={() => setSingleChoice(true)}
                  />
                  <CheckboxSquare>
                    <Icon icon={Check} $size="sm" aria-hidden="true" />
                  </CheckboxSquare>
                  <div>
                    <strong>Single choice</strong>
                    <span>Voters pick one option.</span>
                  </div>
                </RadioCard>
                <RadioCard>
                  <input
                    type="radio"
                    name="choice"
                    value="multi"
                    checked={!singleChoice}
                    onChange={() => setSingleChoice(false)}
                  />
                  <CheckboxSquare>
                    <Icon icon={Check} $size="sm" aria-hidden="true" />
                  </CheckboxSquare>
                  <div>
                    <strong>Multiple choice</strong>
                    <span>Voters can pick any number of options.</span>
                  </div>
                </RadioCard>
              </RadioCards>
            </Section>

            <Section>
              <SectionLabel>
                <Icon icon={List} $size="md" aria-hidden="true" />
                Options
              </SectionLabel>
              <Repeater aria-label="Poll options">
                {options.map((o, i) => (
                  <RepeaterRow key={o.id}>
                    <Input
                      name={`option-${i + 1}`}
                      aria-label={`Option ${i + 1}`}
                      aria-required="true"
                      value={o.label}
                      onChange={(e) => updateOption(o.id, e.target.value)}
                      placeholder={`Option ${i + 1}`}
                    />
                    <Button
                      type="button"
                      $variant="danger"
                      onClick={() => removeOption(o.id)}
                      disabled={options.length <= MIN_OPTIONS}
                      aria-label={`Remove option ${i + 1}`}
                      $size="md"
                      style={{ width: 40, height: 40, padding: 0 }}
                    >
                      <Icon icon={Trash2} $size="md" aria-hidden="true" />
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
                  aria-label="Add option"
                  $size="md"
                  style={{ width: 40, height: 40, padding: 0 }}
                >
                  <Icon icon={Plus} $size="md" aria-hidden="true" />
                </Button>
              </div>
            </Section>
          </>
        )}

        {step === 1 && (
          <>
            <Section>
              <SectionLabel>
                <Icon icon={Eye} $size="md" aria-hidden="true" />
                Visibility
              </SectionLabel>
              <RadioStack role="radiogroup" aria-label="Poll visibility">
                {VISIBILITY_OPTIONS.map((v) => (
                  <RadioCard key={v.value}>
                    <input
                      type="radio"
                      name="vis"
                      value={v.value}
                      checked={visibilityWhen === v.value}
                      onChange={() => setVisibilityWhen(v.value)}
                    />
                    <CheckboxSquare>
                      <Icon icon={Check} $size="sm" aria-hidden="true" />
                    </CheckboxSquare>
                    <div>
                      <strong>{v.title}</strong>
                      <span>{v.body}</span>
                    </div>
                  </RadioCard>
                ))}
              </RadioStack>
              <label>
                <input
                  type="checkbox"
                  checked={showVoters}
                  disabled={visibilityWhen === 'hidden'}
                  onChange={(e) => setShowVoters(e.target.checked)}
                  aria-describedby={visibilityWhen === 'hidden' ? 'show-voters-help' : undefined}
                />{' '}
                Show who voted
              </label>
              {visibilityWhen === 'hidden' && (
                <Helper id="show-voters-help">
                  Hidden polls don&apos;t show results, so showing who voted has no effect.
                </Helper>
              )}
            </Section>

            <Section>
              <SectionLabel>
                <Icon icon={Clock} $size="md" aria-hidden="true" />
                Voting window
              </SectionLabel>
              <SubGroupList>
                <SubSection>
                  <SubLabel>Start</SubLabel>
                  <RadioCard>
                    <input
                      type="radio"
                      name="startMode"
                      value="immediate"
                      checked={startMode === 'immediate'}
                      onChange={() => setStartMode('immediate')}
                    />
                    <CheckboxSquare>
                      <Icon icon={Check} $size="sm" aria-hidden="true" />
                    </CheckboxSquare>
                    <div>
                      <strong>Start now</strong>
                      <span>Poll opens as soon as it&apos;s created.</span>
                    </div>
                  </RadioCard>
                  <RadioCard>
                    <input
                      type="radio"
                      name="startMode"
                      value="scheduled"
                      checked={startMode === 'scheduled'}
                      onChange={() => setStartMode('scheduled')}
                    />
                    <CheckboxSquare>
                      <Icon icon={Check} $size="sm" aria-hidden="true" />
                    </CheckboxSquare>
                    <div>
                      <strong>Schedule for</strong>
                      {startMode === 'scheduled' && (
                        <Input
                          name="scheduled-start"
                          type="datetime-local"
                          value={scheduledStart}
                          onChange={(e) => setScheduledStart(e.target.value)}
                          aria-label="Scheduled start"
                          style={{ marginTop: '8px' }}
                        />
                      )}
                    </div>
                  </RadioCard>
                </SubSection>

                <SubSection>
                  <SubLabel>End</SubLabel>
                  <RadioCard>
                    <input
                      type="radio"
                      name="endMode"
                      value="duration"
                      checked={endMode === 'duration'}
                      onChange={() => setEndMode('duration')}
                    />
                    <CheckboxSquare>
                      <Icon icon={Check} $size="sm" aria-hidden="true" />
                    </CheckboxSquare>
                    <div>
                      <strong>
                        After {durationDays} days {durationHours} hours
                      </strong>
                      {endMode === 'duration' && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                          <Input
                            name="dur-days"
                            type="number"
                            min={0}
                            max={30}
                            value={durationDays}
                            onChange={(e) => setDurationDays(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                            aria-label="Duration days"
                            placeholder="Days"
                          />
                          <Input
                            name="dur-hours"
                            type="number"
                            min={0}
                            max={23}
                            value={durationHours}
                            onChange={(e) => setDurationHours(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                            aria-label="Duration hours"
                            placeholder="Hours"
                          />
                        </div>
                      )}
                      <Helper>Min 5 minutes, max 30 days.</Helper>
                    </div>
                  </RadioCard>
                  <RadioCard>
                    <input
                      type="radio"
                      name="endMode"
                      value="specific"
                      checked={endMode === 'specific'}
                      onChange={() => setEndMode('specific')}
                    />
                    <CheckboxSquare>
                      <Icon icon={Check} $size="sm" aria-hidden="true" />
                    </CheckboxSquare>
                    <div>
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
                    </div>
                  </RadioCard>
                </SubSection>
              </SubGroupList>
            </Section>
          </>
        )}

        {step === 2 && (
          <>
            <Section>
              <SectionLabel>
                <Icon icon={User} $size="md" aria-hidden="true" />
                Your name
              </SectionLabel>
              <Input
                name="creator"
                aria-label="Your name"
                aria-required="true"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="Shown as 'Created by …'"
              />
              <Helper>Voters see this next to the poll.</Helper>
            </Section>

            {error && <FlashAlert type="danger" message={error.message} visible onClose={() => {}} />}
          </>
        )}
      </StepContent>

      {stepError && <ErrorText role="alert">{stepError}</ErrorText>}

      <StepNav>
        {step > 0 && (
          <BackBtn
            type="button"
            onClick={goBack}
            aria-label="Back"
            $size="lg"
            style={{ width: 48, height: 48, padding: 0 }}
          >
            <Icon icon={ArrowLeft} $size="lg" aria-hidden="true" />
          </BackBtn>
        )}
        {onLastStep ? (
          <Button
            type="submit"
            $variant="primary"
            $size="lg"
            $loading={isCreating}
            $loadingText="Creating…"
            aria-label="Create poll"
            style={{ width: 48, height: 48, padding: 0 }}
          >
            <Icon icon={Check} $size="lg" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="submit"
            $variant="primary"
            $size="lg"
            aria-label="Continue"
            style={{ width: 48, height: 48, padding: 0 }}
          >
            <Icon icon={ArrowRight} $size="lg" aria-hidden="true" />
          </Button>
        )}
      </StepNav>
    </Form>
  )
}

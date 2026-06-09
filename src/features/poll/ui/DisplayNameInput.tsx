import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { Input } from 'shared/ui'
import { DISPLAY_NAME_KEY } from '../config/pollConstants'

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`

const Label = styled.label`
  font-size: ${({ theme }) => theme.fontSizes.micro};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.grey[500]};
`

interface DisplayNameInputProps {
  value: string
  onChange: (value: string) => void
}

const readPersisted = (): string => {
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

const writePersisted = (value: string) => {
  try {
    if (value) localStorage.setItem(DISPLAY_NAME_KEY, value)
    else localStorage.removeItem(DISPLAY_NAME_KEY)
  } catch {
    /* private mode */
  }
}

export const DisplayNameInput = ({ value, onChange }: DisplayNameInputProps) => {
  // Local mirror that:
  //  - seeds from localStorage on first mount (so an empty value prop still
  //    pre-fills from device-local storage)
  //  - is overridden by the controlled value prop when non-empty
  //  - is updated by user typing
  const [internal, setInternal] = useState<string>(() => value || readPersisted())

  useEffect(() => {
    // Only re-sync from prop when the prop actually changes (and differs from
    // what we already have). Avoids clobbering the localStorage-seeded value
    // on the initial mount-when-prop-is-empty case.
    if (value) setInternal(value)
  }, [value])

  const handleChange = (next: string) => {
    const trimmed = next.trim()
    setInternal(trimmed)
    onChange(trimmed)
    writePersisted(trimmed)
  }

  return (
    <Field>
      <Label htmlFor="poll-display-name">Display name (optional)</Label>
      <Input
        name="poll-display-name"
        type="text"
        value={internal}
        placeholder="Shown next to your vote"
        maxLength={40}
        onChange={(e) => handleChange(e.target.value)}
        aria-describedby="poll-display-name-help"
      />
      <span id="poll-display-name-help" style={{ position: 'absolute', left: -9999 }}>
        Optional. Saved on this device only. Skipped if you don't fill it in.
      </span>
    </Field>
  )
}

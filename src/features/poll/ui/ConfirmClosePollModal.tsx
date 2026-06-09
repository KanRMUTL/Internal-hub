import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import styled from 'styled-components'
import { Button, FocusTrap } from 'shared/ui'

interface ConfirmClosePollModalProps {
  open: boolean
  isClosing: boolean
  onConfirm: () => void
  onCancel: () => void
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: ${({ theme }) => theme.background.overlay};
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
  padding: ${({ theme }) => theme.spacing.md};
`

const Dialog = styled.div`
  background: ${({ theme }) => theme.background.surface};
  border: 1px solid ${({ theme }) => theme.colors.grey[200]};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow: ${({ theme }) => theme.shadow.modal};
  width: 100%;
  max-width: 420px;
  padding: ${({ theme }) => theme.spacing.lg};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};

  ${({ theme }) =>
    theme.mode === 'dark' &&
    `
      border-color: ${theme.colors.grey[700]};
    `}
`

const Title = styled.h2`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  color: ${({ theme }) => theme.text};
  line-height: 1.3;
`

const Body = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.text};
  font-size: ${({ theme }) => theme.fontSizes.base};
  line-height: 1.5;
`

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
`

export const ConfirmClosePollModal = ({
  open,
  isClosing,
  onConfirm,
  onCancel,
}: ConfirmClosePollModalProps) => {
  // Lock body scroll while the modal is open, and close on Escape.
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isClosing) {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [open, isClosing, onCancel])

  if (!open) return null

  return createPortal(
    <Backdrop
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isClosing) onCancel()
      }}
    >
      <FocusTrap
        isActive={open}
        initialFocus='[data-testid="poll-confirm-close"]'
        style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
      >
        <Dialog
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-close-title"
          aria-describedby="confirm-close-body"
        >
          <Title id="confirm-close-title">End this poll now?</Title>
          <Body id="confirm-close-body">
            No more votes will be accepted. This can&rsquo;t be undone.
          </Body>
          <Actions>
            <Button $variant="secondary" onClick={onCancel} disabled={isClosing}>
              Keep open
            </Button>
            <Button
              $variant="danger"
              onClick={onConfirm}
              disabled={isClosing}
              $loading={isClosing}
              $loadingText="Ending…"
              data-testid="poll-confirm-close"
            >
              End now
            </Button>
          </Actions>
        </Dialog>
      </FocusTrap>
    </Backdrop>,
    document.body,
  )
}

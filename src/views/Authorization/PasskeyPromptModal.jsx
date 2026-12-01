import { Fingerprint } from '@mui/icons-material'
import { Box, Button, Modal, ModalDialog, Typography } from '@mui/joy'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { guessDeviceName, registerPasskey } from '../../utils/Passkey'

// Shown right after a successful login when the account has no passkeys yet
// (see maybePromptPasskeySetup in LoginView.jsx). Purely an invitation - "Not
// now" just moves on, it never blocks getting into the app.
const PasskeyPromptModal = ({ onDone, open }) => {
  const { t } = useTranslation('auth')
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState('')

  const handleSetUp = async () => {
    setError('')
    setRegistering(true)
    try {
      await registerPasskey(guessDeviceName())
      onDone()
    } catch (e) {
      if (e?.name === 'NotAllowedError') {
        // User cancelled the OS prompt - treat like "Not now", not an error.
        onDone()
        return
      }
      setError(t('passkeyPrompt.errorMessage'))
    } finally {
      setRegistering(false)
    }
  }

  return (
    <Modal open={open} onClose={onDone}>
      <ModalDialog sx={{ maxWidth: 420 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Fingerprint color='primary' sx={{ fontSize: 32 }} />
            <Typography level='title-lg'>{t('passkeyPrompt.title')}</Typography>
          </Box>
          <Typography level='body-md'>
            {t('passkeyPrompt.description')}
          </Typography>
          {error && (
            <Typography level='body-sm' color='danger'>
              {error}
            </Typography>
          )}
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button variant='plain' color='neutral' onClick={onDone}>
              {t('passkeyPrompt.notNow')}
            </Button>
            <Button
              variant='solid'
              color='primary'
              loading={registering}
              onClick={handleSetUp}
            >
              {t('passkeyPrompt.setUp')}
            </Button>
          </Box>
        </Box>
      </ModalDialog>
    </Modal>
  )
}

export default PasskeyPromptModal

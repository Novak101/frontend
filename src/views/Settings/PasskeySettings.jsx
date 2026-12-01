import { Delete, Edit, Fingerprint } from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  IconButton,
  Input,
  Typography,
} from '@mui/joy'
import moment from 'moment'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DeletePasskeyApi,
  GetPasskeys,
  RenamePasskeyApi,
} from '../../utils/Fetcher'
import {
  guessDeviceName,
  isPasskeySupported,
  registerPasskey,
} from '../../utils/Passkey'
import LoadingComponent from '../components/Loading'
import SettingsLayout from './SettingsLayout'

const PasskeySettings = () => {
  const { t } = useTranslation('settings')
  const [passkeys, setPasskeys] = useState([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')

  const fetchPasskeys = async () => {
    try {
      setLoading(true)
      const response = await GetPasskeys()
      if (response.ok) {
        const data = await response.json()
        setPasskeys(data.res || [])
      }
    } catch (e) {
      console.error('Error fetching passkeys:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPasskeys()
  }, [])

  const handleAddPasskey = async () => {
    setError('')
    setSuccess('')
    if (!isPasskeySupported()) {
      setError(t('passkeys.errors.unsupported'))
      return
    }
    setAdding(true)
    try {
      await registerPasskey(guessDeviceName())
      setSuccess(t('passkeys.addedSuccess'))
      fetchPasskeys()
    } catch (e) {
      if (e?.name !== 'NotAllowedError') {
        console.error('Error adding passkey:', e)
        setError(t('passkeys.errors.addFailed'))
      }
    } finally {
      setAdding(false)
    }
  }

  const startRename = passkey => {
    setEditingId(passkey.id)
    setEditingName(passkey.name)
  }

  const saveRename = async id => {
    const name = editingName.trim()
    if (!name) return
    try {
      const response = await RenamePasskeyApi(id, name)
      if (response.ok) {
        setPasskeys(prev => prev.map(p => (p.id === id ? { ...p, name } : p)))
      }
    } catch (e) {
      console.error('Error renaming passkey:', e)
    } finally {
      setEditingId(null)
    }
  }

  const handleDelete = async id => {
    try {
      const response = await DeletePasskeyApi(id)
      if (response.ok) {
        setPasskeys(prev => prev.filter(p => p.id !== id))
      }
    } catch (e) {
      console.error('Error deleting passkey:', e)
    }
  }

  if (loading) {
    return <LoadingComponent />
  }

  return (
    <SettingsLayout title={t('passkeys.title')}>
      <div className='grid gap-4 py-4' id='passkeys'>
        <Typography level='body-md'>{t('passkeys.description')}</Typography>

        {!isPasskeySupported() && (
          <Alert color='warning'>{t('passkeys.errors.unsupported')}</Alert>
        )}

        {success && (
          <Alert color='success' onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}
        {error && (
          <Alert color='danger' onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {passkeys.length === 0 ? (
          <Typography level='body-sm' sx={{ color: 'text.tertiary' }}>
            {t('passkeys.noPasskeys')}
          </Typography>
        ) : (
          passkeys.map(passkey => (
            <Card key={passkey.id} variant='outlined'>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    flex: 1,
                  }}
                >
                  <Fingerprint color='primary' />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {editingId === passkey.id ? (
                      <Input
                        size='sm'
                        autoFocus
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveRename(passkey.id)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        onBlur={() => saveRename(passkey.id)}
                      />
                    ) : (
                      <Typography level='title-md'>{passkey.name}</Typography>
                    )}
                    <Typography
                      level='body-sm'
                      sx={{ color: 'text.secondary' }}
                    >
                      {t('passkeys.added')}{' '}
                      {moment(passkey.createdAt).format('MMM D, YYYY')}
                      {passkey.lastUsedAt &&
                        ` · ${t('passkeys.lastUsed')} ${moment(passkey.lastUsedAt).fromNow()}`}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <IconButton
                    size='sm'
                    variant='plain'
                    color='neutral'
                    onClick={() => startRename(passkey)}
                  >
                    <Edit fontSize='small' />
                  </IconButton>
                  <IconButton
                    size='sm'
                    variant='plain'
                    color='danger'
                    onClick={() => handleDelete(passkey.id)}
                  >
                    <Delete fontSize='small' />
                  </IconButton>
                </Box>
              </Box>
            </Card>
          ))
        )}

        <Button
          color='primary'
          variant='solid'
          startDecorator={
            adding ? <CircularProgress size='sm' /> : <Fingerprint />
          }
          disabled={adding || !isPasskeySupported()}
          onClick={handleAddPasskey}
          sx={{ alignSelf: 'flex-start' }}
        >
          {t('passkeys.addPasskey')}
        </Button>
      </div>
    </SettingsLayout>
  )
}

export default PasskeySettings

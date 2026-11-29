import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import SendIcon from '@mui/icons-material/Send'
import {
  Avatar,
  Box,
  CircularProgress,
  IconButton,
  Textarea,
  Typography,
} from '@mui/joy'
import moment from 'moment'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  useChoreComments,
  useCreateChoreComment,
  useDeleteChoreComment,
  useUpdateChoreComment,
} from '../../queries/CommentQueries'
import { useNotification } from '../../service/NotificationProvider'
import { resolvePhotoURL } from '../../utils/Helpers'

const getRelativeTime = dateToDisplay => {
  const now = moment()
  const when = moment(dateToDisplay)
  const diffInHours = now.diff(when, 'hours')
  const diffInDays = now.diff(when, 'days')

  if (diffInHours < 1) {
    return 'Just now'
  } else if (diffInHours < 24) {
    return `${diffInHours}h ago`
  } else if (diffInDays < 7) {
    return `${diffInDays}d ago`
  }
  return when.format('MMM DD')
}

const ChoreComments = ({ choreId, performers = [], currentUserId }) => {
  const { t } = useTranslation('chores')
  const { showError } = useNotification()
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState('')

  const { data: comments = [], isLoading } = useChoreComments(choreId)
  const createComment = useCreateChoreComment(choreId)
  const updateComment = useUpdateChoreComment(choreId)
  const deleteComment = useDeleteChoreComment(choreId)

  const handlePost = () => {
    const text = draft.trim()
    if (!text) return
    createComment.mutate(text, {
      onSuccess: () => setDraft(''),
      onError: error => {
        showError({
          title: t('choreView.commentFailedTitle'),
          message: error.message,
        })
      },
    })
  }

  const startEdit = comment => {
    setEditingId(comment.id)
    setEditDraft(comment.text)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditDraft('')
  }

  const handleSaveEdit = commentId => {
    const text = editDraft.trim()
    if (!text) return
    updateComment.mutate(
      { commentId, text },
      {
        onSuccess: () => {
          setEditingId(null)
          setEditDraft('')
        },
        onError: error => {
          showError({
            title: t('choreView.commentEditFailedTitle'),
            message: error.message,
          })
        },
      },
    )
  }

  const handleDelete = commentId => {
    deleteComment.mutate(commentId, {
      onError: error => {
        showError({
          title: t('choreView.commentDeleteFailedTitle'),
          message: error.message,
        })
      },
    })
  }

  return (
    <Box sx={{ p: 0, m: 0, mb: 2 }}>
      <Typography level='title-md' sx={{ mb: 1 }}>
        {t('choreView.commentsLabel')}
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <Textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={t('choreView.commentPlaceholder')}
          minRows={1}
          maxRows={6}
          sx={{ flex: 1 }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handlePost()
            }
          }}
        />
        <IconButton
          variant='solid'
          color='primary'
          disabled={!draft.trim() || createComment.isPending}
          onClick={handlePost}
          sx={{ alignSelf: 'flex-end' }}
        >
          {createComment.isPending ? (
            <CircularProgress size='sm' />
          ) : (
            <SendIcon />
          )}
        </IconButton>
      </Box>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
          <CircularProgress size='sm' />
        </Box>
      ) : comments.length === 0 ? (
        <Typography level='body-sm' sx={{ color: 'text.tertiary' }}>
          {t('choreView.noComments')}
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {comments.map(comment => {
            const author = performers.find(p => p.userId === comment.userId)
            const isEditing = editingId === comment.id
            const wasEdited =
              comment.updatedAt &&
              moment(comment.updatedAt).diff(moment(comment.createdAt), 'seconds') > 0
            return (
              <Box key={comment.id} sx={{ display: 'flex', gap: 1 }}>
                <Avatar
                  size='sm'
                  src={resolvePhotoURL(author?.image)}
                  sx={{ width: 28, height: 28, flexShrink: 0 }}
                >
                  {author?.displayName?.charAt(0)}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
                    <Typography level='body-sm' sx={{ fontWeight: 600 }}>
                      {author?.displayName || t('choreView.unknownUser')}
                    </Typography>
                    <Typography level='body-xs' sx={{ color: 'text.tertiary' }}>
                      {getRelativeTime(comment.createdAt)}
                      {wasEdited ? ` (${t('choreView.commentEdited')})` : ''}
                    </Typography>
                  </Box>
                  {isEditing ? (
                    <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                      <Textarea
                        value={editDraft}
                        onChange={e => setEditDraft(e.target.value)}
                        minRows={1}
                        maxRows={6}
                        autoFocus
                        sx={{ flex: 1 }}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault()
                            handleSaveEdit(comment.id)
                          } else if (e.key === 'Escape') {
                            cancelEdit()
                          }
                        }}
                      />
                      <IconButton
                        size='sm'
                        variant='plain'
                        color='success'
                        disabled={!editDraft.trim() || updateComment.isPending}
                        onClick={() => handleSaveEdit(comment.id)}
                      >
                        <CheckIcon fontSize='small' />
                      </IconButton>
                      <IconButton
                        size='sm'
                        variant='plain'
                        color='neutral'
                        onClick={cancelEdit}
                      >
                        <CloseIcon fontSize='small' />
                      </IconButton>
                    </Box>
                  ) : (
                    <Typography
                      level='body-sm'
                      sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                    >
                      {comment.text}
                    </Typography>
                  )}
                </Box>
                {!isEditing && comment.userId === currentUserId && (
                  <Box sx={{ display: 'flex', alignSelf: 'flex-start' }}>
                    <IconButton
                      size='sm'
                      variant='plain'
                      color='neutral'
                      onClick={() => startEdit(comment)}
                    >
                      <EditIcon fontSize='small' />
                    </IconButton>
                    <IconButton
                      size='sm'
                      variant='plain'
                      color='neutral'
                      onClick={() => handleDelete(comment.id)}
                    >
                      <DeleteIcon fontSize='small' />
                    </IconButton>
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
      )}
    </Box>
  )
}

export default ChoreComments

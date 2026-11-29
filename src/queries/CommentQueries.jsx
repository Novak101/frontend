import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CreateChoreComment,
  DeleteChoreComment,
  GetChoreComments,
  UpdateChoreComment,
} from '../utils/Fetcher'

export const useChoreComments = choreId =>
  useQuery({
    queryKey: ['choreComments', choreId],
    queryFn: async () => {
      const response = await GetChoreComments(choreId)
      const data = await response.json()
      return data.res || []
    },
    enabled: !!choreId,
  })

export const useCreateChoreComment = choreId => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async text => {
      const response = await CreateChoreComment(choreId, text)
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.error || 'Failed to add comment')
      }
      const data = await response.json()
      return data.res
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['choreComments', choreId] })
    },
  })
}

export const useUpdateChoreComment = choreId => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ commentId, text }) => {
      const response = await UpdateChoreComment(choreId, commentId, text)
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.error || 'Failed to update comment')
      }
      const data = await response.json()
      return data.res
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['choreComments', choreId] })
    },
  })
}

export const useDeleteChoreComment = choreId => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async commentId => {
      const response = await DeleteChoreComment(choreId, commentId)
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.error || 'Failed to delete comment')
      }
      return commentId
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['choreComments', choreId] })
    },
  })
}

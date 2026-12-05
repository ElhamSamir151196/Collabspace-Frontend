import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { aiApi } from './api'
import type { AiConversation, AiMessage, AskAiBody } from './types'

export const aiKeys = {
  all: ['ai'] as const,
  status: () => [...aiKeys.all, 'status'] as const,
  conversations: () => [...aiKeys.all, 'conversations'] as const,
  conversation: (id: number) => [...aiKeys.all, 'conversation', id] as const,
}

/** Whether AI features are on; they are hidden when the admin turned AI off. */
export function useAiStatus() {
  return useQuery({
    queryKey: aiKeys.status(),
    queryFn: aiApi.status,
    staleTime: 5 * 60_000,
  })
}

export function useAskAi() {
  return useMutation({ mutationFn: (body: AskAiBody) => aiApi.ask(body) })
}

// ---------------------------------------------------------------------------
// AI Assistant chats
// ---------------------------------------------------------------------------

export function useAiConversations(enabled = true) {
  return useQuery({
    queryKey: aiKeys.conversations(),
    queryFn: () => aiApi.conversations(),
    enabled,
  })
}

export function useAiConversation(id: number) {
  return useQuery({
    queryKey: aiKeys.conversation(id),
    queryFn: () => aiApi.conversation(id),
    enabled: id > 0,
  })
}

/** First question of a new chat: the API creates it and answers in one request. */
export function useStartAiConversation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (message: string) => aiApi.startConversation(message),
    onSuccess: ({ data }) => {
      client.setQueryData(aiKeys.conversation(data.id), data)
      void client.invalidateQueries({ queryKey: aiKeys.conversations() })
    },
  })
}

/** A question shown at once (negative id) while the answer is being written. */
function pendingQuestion(content: string): AiMessage {
  return {
    id: -Date.now(),
    role: 'user',
    content,
    model: null,
    created_at: new Date().toISOString(),
  }
}

/**
 * Optimistic: the question appears at once; the API's question + answer replace it.
 * On error the question is taken out again (the composer gets the text back).
 */
export function useSendAiMessage(id: number) {
  const client = useQueryClient()
  const key = aiKeys.conversation(id)

  return useMutation({
    mutationFn: (content: string) => aiApi.send(id, content),
    onMutate: async (content) => {
      await client.cancelQueries({ queryKey: key })
      const pending = pendingQuestion(content)
      client.setQueryData<AiConversation>(key, (chat) =>
        chat ? { ...chat, messages: [...(chat.messages ?? []), pending] } : chat,
      )
      return { pendingId: pending.id }
    },
    onSuccess: ({ data }, _content, context) => {
      client.setQueryData<AiConversation>(key, (chat) =>
        chat
          ? {
              ...chat,
              messages: [
                ...(chat.messages ?? []).filter((message) => message.id !== context?.pendingId),
                data.question,
                data.answer,
              ],
            }
          : chat,
      )
      // The list shows the latest message and the title the first question gave.
      void client.invalidateQueries({ queryKey: aiKeys.conversations() })
    },
    onError: (_error, _content, context) => {
      client.setQueryData<AiConversation>(key, (chat) =>
        chat
          ? {
              ...chat,
              messages: (chat.messages ?? []).filter(
                (message) => message.id !== context?.pendingId,
              ),
            }
          : chat,
      )
    },
  })
}

export function useDeleteAiConversation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => aiApi.deleteConversation(id),
    onSuccess: (_result, id) => {
      client.removeQueries({ queryKey: aiKeys.conversation(id) })
      void client.invalidateQueries({ queryKey: aiKeys.conversations() })
    },
  })
}

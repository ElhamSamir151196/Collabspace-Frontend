import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Modal } from '@/components/ui'
import { useCurrentUser } from '@/features/auth/hooks'
import { UserPicker } from '@/features/users/components/UserPicker'
import type { UserSummary } from '@/types/models'
import { useStartDirectChat } from '../hooks'

/** "New chat": pick a person, open (or create) the 1:1 chat with them. */
export function NewChatModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const me = useCurrentUser()
  const navigate = useNavigate()
  const start = useStartDirectChat()
  const [person, setPerson] = useState<UserSummary[]>([])

  const close = (next: boolean) => {
    if (start.isPending) return
    if (!next) setPerson([])
    onOpenChange(next)
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title="New chat"
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={person.length === 0}
            loading={start.isPending}
            onClick={() =>
              person[0] &&
              start.mutate(person[0].id, {
                onSuccess: ({ data }) => {
                  setPerson([])
                  onOpenChange(false)
                  navigate(`/chats/${data.id}`)
                },
              })
            }
          >
            Open chat
          </Button>
        </>
      }
    >
      <UserPicker
        label="Person"
        placeholder="Search by name"
        // One person: picking someone replaces the previous choice.
        value={person}
        onChange={(users) => setPerson(users.slice(-1))}
        excludeIds={me ? [me.id] : []}
      />
    </Modal>
  )
}

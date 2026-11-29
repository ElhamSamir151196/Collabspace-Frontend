import { MoreVertical, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import {
  Avatar,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuItem,
  EmptyState,
  ErrorState,
  Modal,
  Progress,
  Skeleton,
} from '@/components/ui'
import { useTeamOptions, useTeamWorkload } from '@/features/teams/hooks'
import { notify } from '@/lib/notify'
import { useProjectContext } from '../context'
import { useAddProjectTeams, useProjectTeams, useRemoveProjectTeam } from '../hooks'
import type { ProjectTeam } from '../types'

/** Teams tab: one card per assigned team with each member's tasks in this project. */
export function ProjectTeamsPage() {
  const { project } = useProjectContext()
  const teams = useProjectTeams(project.slug)
  const [assigning, setAssigning] = useState(false)
  const canManage = project.can.manage_members

  return (
    <>
      {canManage && (
        <div className="mb-4 flex justify-end">
          <Button pill size="sm" onClick={() => setAssigning(true)}>
            Assign Teams <Plus />
          </Button>
        </div>
      )}

      {teams.error ? (
        <Card>
          <ErrorState error={teams.error} onRetry={() => void teams.refetch()} />
        </Card>
      ) : !teams.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-72 rounded-card" />
          ))}
        </div>
      ) : teams.data.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users />}
            title="No teams in this project"
            description={
              canManage
                ? 'Assign teams so their members can work on the project.'
                : 'The project manager has not assigned any team yet.'
            }
          />
        </Card>
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {teams.data.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              projectId={project.id}
              slug={project.slug}
              canManage={canManage}
            />
          ))}
        </div>
      )}

      {canManage && (
        <AssignTeamsModal
          open={assigning}
          onOpenChange={setAssigning}
          slug={project.slug}
          assignedIds={(teams.data ?? []).map((team) => team.id)}
        />
      )}
    </>
  )
}

function TeamCard({
  team,
  projectId,
  slug,
  canManage,
}: {
  team: ProjectTeam
  projectId: number
  slug: string
  canManage: boolean
}) {
  const workload = useTeamWorkload(team.id, projectId)
  const removeTeam = useRemoveProjectTeam(slug)
  const [confirming, setConfirming] = useState(false)

  const assigned = workload.data?.reduce((sum, member) => sum + member.assigned, 0) ?? 0
  const completed = workload.data?.reduce((sum, member) => sum + member.completed, 0) ?? 0
  const percent = assigned > 0 ? Math.round((completed / assigned) * 100) : 0

  return (
    <Card className="overflow-hidden p-0">
      <header
        className="flex items-center justify-between gap-2 px-4 py-3"
        style={{ backgroundColor: team.color ?? 'var(--color-surface-muted)' }}
      >
        <h2 className="truncate font-semibold text-secondary">{team.name}</h2>
        <div className="flex items-center gap-1">
          {workload.data && (
            <span className="text-xs font-medium text-secondary/80">{percent}% Completed</span>
          )}
          {canManage && (
            <DropdownMenu
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  aria-label={`${team.name} actions`}
                >
                  <MoreVertical />
                </Button>
              }
            >
              <DropdownMenuItem icon={<Trash2 />} destructive onSelect={() => setConfirming(true)}>
                Remove from project
              </DropdownMenuItem>
            </DropdownMenu>
          )}
        </div>
      </header>

      <div className="p-4">
        {workload.error ? (
          <ErrorState error={workload.error} onRetry={() => void workload.refetch()} />
        ) : !workload.data ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : workload.data.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted">No members in this team.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="pb-2 text-start font-medium">
                  Name
                </th>
                <th scope="col" className="pb-2 text-end font-medium">
                  Tasks
                </th>
              </tr>
            </thead>
            <tbody>
              {workload.data.map((member) => (
                <tr key={member.id}>
                  <td className="py-2 pe-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={member.name} src={member.avatar_url} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline gap-1.5 truncate text-xs font-medium">
                          {member.name}
                          {member.position && (
                            <span className="truncate text-[10px] font-normal text-muted">
                              {member.position}
                            </span>
                          )}
                        </p>
                        <Progress
                          value={
                            member.assigned > 0 ? (member.completed / member.assigned) * 100 : 0
                          }
                          className="mt-1"
                          label={`${member.name}: ${member.completed} of ${member.assigned} tasks completed`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2 text-end align-bottom text-xs text-muted">
                    {member.completed}/{member.assigned}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Remove ${team.name}?`}
        description="Its members lose access to the project (unless they are guests). A team that still has tasks in the project can't be removed."
        confirmLabel="Remove team"
        destructive
        loading={removeTeam.isPending}
        onConfirm={() =>
          removeTeam.mutate(team.id, {
            onSuccess: ({ message }) => notify.success(message ?? 'Team removed.'),
            // The 422 "still has tasks" message is shown as a toast by the API client.
            onSettled: () => setConfirming(false),
          })
        }
      />
    </Card>
  )
}

function AssignTeamsModal({
  open,
  onOpenChange,
  slug,
  assignedIds,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slug: string
  assignedIds: number[]
}) {
  const teams = useTeamOptions(open)
  const addTeams = useAddProjectTeams(slug)
  const [selected, setSelected] = useState<number[]>([])
  const available = (teams.data ?? []).filter((team) => !assignedIds.includes(team.id))

  const close = (next: boolean) => {
    if (addTeams.isPending) return
    if (!next) setSelected([])
    onOpenChange(next)
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title="Assign Teams"
      description="Members of these teams join the project and its team chat channel."
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={selected.length === 0}
            loading={addTeams.isPending}
            onClick={() =>
              addTeams.mutate(selected, {
                onSuccess: ({ message }) => {
                  notify.success(message ?? 'Teams assigned.')
                  setSelected([])
                  onOpenChange(false)
                },
              })
            }
          >
            Assign {selected.length > 0 ? `(${selected.length})` : ''}
          </Button>
        </>
      }
    >
      {teams.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : available.length === 0 ? (
        <p className="text-sm text-muted">Every team is already in this project.</p>
      ) : (
        <fieldset>
          <legend className="sr-only">Teams</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {available.map((team) => (
              <Checkbox
                key={team.id}
                label={
                  <span>
                    {team.name}
                    <span className="ms-1 text-xs text-muted">
                      ({team.members_count ?? 0} members)
                    </span>
                  </span>
                }
                checked={selected.includes(team.id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, team.id]
                      : current.filter((id) => id !== team.id),
                  )
                }
              />
            ))}
          </div>
        </fieldset>
      )}
    </Modal>
  )
}

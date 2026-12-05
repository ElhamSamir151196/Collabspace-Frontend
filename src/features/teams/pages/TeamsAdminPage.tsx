import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { notify } from '@/lib/notify'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import { TeamFormModal } from '../components/TeamFormModal'
import { TeamMembersModal } from '../components/TeamMembersModal'
import { useDeleteTeam, useTeams } from '../hooks'
import type { Team } from '../types'

/** /admin/teams?search=&page= — create, edit and delete teams, manage members (teams.manage). */
export function TeamsAdminPage() {
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const teams = useTeams({ search: search.value || undefined, sort: 'name', page, per_page: 15 })
  const remove = useDeleteTeam()

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Team | null>(null)
  const [membersOf, setMembersOf] = useState<number | undefined>(undefined)
  const [deleting, setDeleting] = useState<Team | null>(null)

  return (
    <>
      <PageHeader
        title="Teams"
        actions={
          <Button pill onClick={() => setCreating(true)}>
            New team <Plus />
          </Button>
        }
      />

      <div className="mb-4 w-full sm:w-64">
        <Input
          type="search"
          aria-label="Search teams"
          placeholder="Search teams"
          leadingIcon={<Search />}
          value={search.text}
          onChange={(event) => search.setText(event.target.value)}
        />
      </div>

      <Card className="p-2">
        {teams.error && !teams.data ? (
          <ErrorState error={teams.error} onRetry={() => void teams.refetch()} />
        ) : !teams.data ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : teams.data.items.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title={search.value ? 'No teams found' : 'No teams yet'}
            description={search.value ? 'Try another name.' : 'Create the first team.'}
          />
        ) : (
          <div className="px-2 pb-2" aria-busy={teams.isFetching}>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Team</TableHeaderCell>
                  <TableHeaderCell>Leader</TableHeaderCell>
                  <TableHeaderCell className="text-end">Members</TableHeaderCell>
                  <TableHeaderCell className="text-end">Actions</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {teams.data.items.map((team) => (
                  <TableRow key={team.id}>
                    <TableCell>
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden
                          className="size-3 shrink-0 rounded-full bg-primary ring-1 ring-border"
                          style={team.color ? { backgroundColor: team.color } : undefined}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">{team.name}</span>
                          {team.description && (
                            <span className="block max-w-md truncate text-xs text-muted">
                              {team.description}
                            </span>
                          )}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="text-muted">
                      {team.leader ? (
                        <span className="flex items-center gap-2">
                          <Avatar name={team.leader.name} src={team.leader.avatar_url} size="xs" />
                          {team.leader.name}
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="text-end">{team.members_count ?? 0}</TableCell>
                    <TableCell>
                      <span className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setMembersOf(team.id)}>
                          <Users /> Members
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Edit ${team.name}`}
                          onClick={() => setEditing(team)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted hover:text-danger"
                          aria-label={`Delete ${team.name}`}
                          onClick={() => setDeleting(team)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="px-2">
              <Pagination
                meta={teams.data.pagination}
                itemLabel="teams"
                onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
              />
            </div>
          </div>
        )}
      </Card>

      <TeamFormModal
        open={creating}
        onOpenChange={setCreating}
        // A new team usually needs people next.
        onCreated={(team) => setMembersOf(team.id)}
      />
      <TeamFormModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        team={editing ?? undefined}
      />
      <TeamMembersModal
        teamId={membersOf}
        onOpenChange={(open) => !open && setMembersOf(undefined)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete team"
        description={
          deleting &&
          `Delete ${deleting.name}? Its members stay in the workspace; only the team goes away.`
        }
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Team deleted.')
              setDeleting(null)
            },
          })
        }
      />
    </>
  )
}

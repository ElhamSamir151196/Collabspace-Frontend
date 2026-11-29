import { Users } from 'lucide-react'
import { useState } from 'react'
import {
  Avatar,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  Progress,
  Select,
  Skeleton,
} from '@/components/ui'
import { useTeamWorkload } from '@/features/teams/hooks'
import type { DashboardTeam } from '../types'

export interface TeamsCardProps {
  teams: DashboardTeam[]
  /** The dashboard's project filter also narrows the workload numbers. */
  projectId?: number
}

/**
 * "Teams": pick one of my teams (all teams for admins) and see each member's
 * completed / assigned tasks (GET /teams/{team}/workload).
 */
export function TeamsCard({ teams, projectId }: TeamsCardProps) {
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  // The first team is the default; falls back to it if the selected one disappears.
  const team = teams.find((item) => item.id === selectedId) ?? teams[0]

  return (
    <Card>
      <CardHeader
        title="Teams"
        action={
          teams.length > 1 && team ? (
            <Select
              variant="pill"
              aria-label="Team"
              value={String(team.id)}
              onChange={(event) => setSelectedId(Number(event.target.value))}
              options={teams.map((item) => ({ value: String(item.id), label: item.name }))}
            />
          ) : (
            team && <span className="text-xs text-muted">{team.name}</span>
          )
        }
      />
      {team ? (
        <TeamWorkload teamId={team.id} projectId={projectId} />
      ) : (
        <EmptyState
          icon={<Users />}
          title="You're not in a team yet"
          description="Teams you join will show up here with their workload."
        />
      )}
    </Card>
  )
}

function TeamWorkload({ teamId, projectId }: { teamId: number; projectId?: number }) {
  const { data: members, error, isPending, refetch } = useTeamWorkload(teamId, projectId)

  if (isPending) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="size-6 rounded-full" />
            <Skeleton className="h-3 flex-1" />
          </div>
        ))}
      </div>
    )
  }
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (members.length === 0) {
    return <EmptyState icon={<Users />} title="No members in this team" />
  }

  return (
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
        {members.map((member) => (
          <tr key={member.id}>
            <td className="py-1.5 pe-3">
              <div className="flex items-center gap-2">
                <Avatar name={member.name} src={member.avatar_url} size="xs" />
                <span className="truncate text-xs font-medium">{member.name}</span>
                {member.is_leader && (
                  <Badge tone="neutral" className="px-1.5 py-0 text-[10px]">
                    Leader
                  </Badge>
                )}
              </div>
              <Progress
                value={member.assigned > 0 ? (member.completed / member.assigned) * 100 : 0}
                className="ms-8 mt-1.5 w-[calc(100%-2rem)]"
                label={`${member.name}: ${member.completed} of ${member.assigned} tasks completed`}
              />
            </td>
            <td className="py-1.5 text-end align-top text-xs text-muted">
              {member.completed}/{member.assigned}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

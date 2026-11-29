import { FolderKanban, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Progress,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { Can } from '@/features/auth/components/Can'
import { formatDate } from '@/lib/format'
import { useDebouncedValue } from '@/lib/hooks'
import type { Priority, ProjectStatus } from '@/types/models'
import { ProjectFormModal } from '../components/ProjectFormModal'
import { PriorityText, ProjectStatusBadge } from '../components/ProjectBadges'
import { ProjectIcon } from '../components/ProjectIcon'
import { useProjects } from '../hooks'
import { PRIORITY_OPTIONS, PROJECT_SORT_OPTIONS, PROJECT_STATUS_OPTIONS } from '../options'
import type { ProjectListParams } from '../types'

const PER_PAGE = 15

/**
 * All Projects (GET /projects). Search, filters, sort and page are kept in the URL,
 * so the view survives a reload and the back button.
 */
export function ProjectsPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(false)

  // The search box updates the URL only after typing stops (one request, not one per key).
  const [searchText, setSearchText] = useState(params.get('search') ?? '')
  const search = useDebouncedValue(searchText.trim(), 350)

  const status = (params.get('status') as ProjectStatus | null) ?? undefined
  const priority = (params.get('priority') as Priority | null) ?? undefined
  const sort = (params.get('sort') as ProjectListParams['sort'] | null) ?? '-created_at'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const query: ProjectListParams = {
    search: params.get('search') || undefined,
    status,
    priority,
    sort,
    page,
    per_page: PER_PAGE,
  }
  const projects = useProjects(query)

  const setParam = (key: string, value: string | undefined) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        // Any filter change starts again from page 1.
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )

  // Keep the URL in step with the debounced search text.
  useEffect(() => {
    setParams(
      (current) => {
        if ((current.get('search') ?? '') === search) return current
        const next = new URLSearchParams(current)
        if (search) next.set('search', search)
        else next.delete('search')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [search, setParams])

  const hasFilters = Boolean(params.get('search') || status || priority)

  return (
    <>
      <PageHeader
        title="All Projects"
        actions={
          <Can permission="projects.create">
            <Button pill onClick={() => setCreating(true)}>
              Add Project <Plus />
            </Button>
          </Can>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-72">
          <Input
            type="search"
            aria-label="Search projects"
            placeholder="Search"
            leadingIcon={<Search />}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="rounded-full bg-surface-muted"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ms-auto">
          <Select
            variant="pill"
            aria-label="Status"
            placeholder="All statuses"
            options={PROJECT_STATUS_OPTIONS}
            value={status ?? ''}
            onChange={(event) => setParam('status', event.target.value || undefined)}
          />
          <Select
            variant="pill"
            aria-label="Priority"
            placeholder="All priorities"
            options={PRIORITY_OPTIONS}
            value={priority ?? ''}
            onChange={(event) => setParam('priority', event.target.value || undefined)}
          />
          <Select
            variant="pill"
            aria-label="Sort by"
            options={[...PROJECT_SORT_OPTIONS]}
            value={sort}
            onChange={(event) =>
              setParam(
                'sort',
                event.target.value === '-created_at' ? undefined : event.target.value,
              )
            }
          />
        </div>
      </div>

      <Card className="p-0">
        {projects.error && !projects.data ? (
          <ErrorState error={projects.error} onRetry={() => void projects.refetch()} />
        ) : !projects.data ? (
          <TableSkeleton />
        ) : projects.data.items.length === 0 ? (
          <EmptyState
            icon={<FolderKanban />}
            title={hasFilters ? 'No projects match your filters' : 'No projects yet'}
            description={
              hasFilters
                ? 'Try another search or clear the filters.'
                : 'Projects you manage or belong to will show up here.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchText('')
                    setParams({}, { replace: true })
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="px-2 pb-2" aria-busy={projects.isFetching}>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Project Name</TableHeaderCell>
                  <TableHeaderCell>Start Date</TableHeaderCell>
                  <TableHeaderCell>Deadline</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="w-40">Progress</TableHeaderCell>
                  <TableHeaderCell>Teams</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {projects.data.items.map((project) => (
                  <TableRow
                    key={project.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/projects/${project.slug}`)}
                  >
                    <TableCell>
                      {/* A real link, so the row works with the keyboard and middle-click. */}
                      <Link
                        to={`/projects/${project.slug}`}
                        onClick={(event) => event.stopPropagation()}
                        className="flex items-center gap-2 font-medium hover:text-primary"
                      >
                        <ProjectIcon id={project.id} />
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted">{formatDate(project.start_date)}</TableCell>
                    <TableCell className={project.is_overdue ? 'text-danger' : 'text-muted'}>
                      {formatDate(project.deadline)}
                      {project.is_overdue && <span className="sr-only"> (overdue)</span>}
                    </TableCell>
                    <TableCell>
                      <ProjectStatusBadge status={project.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress
                          value={project.progress ?? 0}
                          label={`${project.name} progress`}
                        />
                        <span className="w-9 text-end text-xs text-muted">
                          {project.progress ?? 0}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <TeamChips teams={project.teams ?? []} />
                    </TableCell>
                    <TableCell>
                      <PriorityText priority={project.priority} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="px-2">
              <Pagination
                meta={projects.data.pagination}
                itemLabel="projects"
                onPageChange={(next) => setParam('page', next > 1 ? String(next) : undefined)}
              />
            </div>
          </div>
        )}
      </Card>

      <ProjectFormModal
        open={creating}
        onOpenChange={setCreating}
        onSaved={(project) => navigate(`/projects/${project.slug}`)}
      />
    </>
  )
}

function TeamChips({ teams }: { teams: { id: number; name: string; color: string | null }[] }) {
  if (teams.length === 0) return <span className="text-xs text-subtle">—</span>
  const visible = teams.slice(0, 3)
  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((team) => (
        <Badge
          key={team.id}
          className="text-secondary"
          style={{ backgroundColor: team.color ?? undefined }}
        >
          {team.name}
        </Badge>
      ))}
      {teams.length > visible.length && (
        <Badge tone="neutral">+{teams.length - visible.length}</Badge>
      )}
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  )
}

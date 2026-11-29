import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, Mail, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { PageHeader } from '@/app/layout/PageHeader'
import { TopBar } from '@/app/layout/TopBar'
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  CardHeader,
  Checkbox,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  EmptyState,
  ErrorState,
  Field,
  Gauge,
  Input,
  Modal,
  Progress,
  Select,
  Skeleton,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
} from '@/components/ui'
import { ApiError } from '@/lib/api/errors'
import { notify } from '@/lib/notify'

// Sample values for previewing the components only; real pages get their data from the API.
const people = [
  { id: 1, name: 'Mohanad Wahib', avatar_url: null },
  { id: 2, name: 'Sara Hassan', avatar_url: null },
  { id: 3, name: 'Ali Mohamed', avatar_url: null },
  { id: 4, name: 'Khalid Mousa', avatar_url: null },
  { id: 5, name: 'Mahmoud Salah', avatar_url: null },
]

const sampleUser = { name: 'Mohamed Salah', job_title: 'UI/UX', avatar_url: null, isAdmin: true }

const demoSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'The password must be at least 8 characters.'),
  remember: z.boolean(),
})
type DemoValues = z.infer<typeof demoSchema>

/** Developer page (/dev/ui, dev builds only): every UI component in one place for review. */
export function UiKitPage() {
  return (
    <>
      <PageHeader
        title="UI kit"
        breadcrumbs={[{ label: 'Dev', to: '/dev/status' }, { label: 'UI kit' }]}
        meta={<Badge tone="success">Phase 1</Badge>}
      />

      <div className="grid gap-6">
        <Section title="Top bar (signed in as an admin)">
          <div className="overflow-hidden rounded-lg border border-border">
            <TopBar
              user={sampleUser}
              unreadNotifications={3}
              onSignOut={() => notify.info('Sign out clicked')}
            />
          </div>
        </Section>

        <Section title="Buttons">
          <Row>
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Delete</Button>
            <Button variant="link">Link</Button>
            <Button pill>
              Create Task <Plus />
            </Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </Row>
          <Row>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Tooltip content="More actions">
              <Button variant="ghost" size="icon" aria-label="More actions">
                <MoreVertical />
              </Button>
            </Tooltip>
          </Row>
          <div className="max-w-xs">
            <Button variant="dashed" fullWidth>
              Add Task <Plus />
            </Button>
          </div>
        </Section>

        <Section title="Form (React Hook Form + Zod, submit empty to see errors)">
          <DemoForm />
        </Section>

        <Section title="Badges">
          <Row>
            <Badge tone="danger">High</Badge>
            <Badge tone="warning">Medium</Badge>
            <Badge tone="success">Low</Badge>
            <Badge tone="critical">Critical</Badge>
            <Badge tone="success">42% Completed</Badge>
            <Badge tone="primary">Leader</Badge>
            <Badge tone="neutral" dot>
              To-do
            </Badge>
            <Badge tone="primary" dot>
              In Progress
            </Badge>
          </Row>
        </Section>

        <Section title="Avatars">
          <Row>
            <Avatar name="Mohamed Salah" size="xs" />
            <Avatar name="Mohamed Salah" size="sm" online />
            <Avatar name="Sara Hassan" size="md" online={false} />
            <Avatar name="Ali Mohamed" size="lg" />
            <Avatar name="Broken Image" src="/missing.png" size="md" />
            <AvatarGroup people={people} max={3} />
          </Row>
        </Section>

        <div className="grid gap-6 md:grid-cols-2">
          <Section title="Progress">
            <div className="space-y-4">
              <LabeledProgress label="Creat Wireframes" value={82} />
              <LabeledProgress label="Pending" value={34} tone="warning" />
              <LabeledProgress label="Completed" value={23} tone="success" />
              <Progress value={71} color="#7e3a8f" size="md" label="Alpha" />
            </div>
          </Section>

          <Section title="Gauge">
            <Row>
              <Gauge value={33} label="Completion rate" size={120} />
              <Gauge value={78} caption="Project Completed" label="Project progress" />
            </Row>
          </Section>
        </div>

        <Section title="Tabs">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="tasks">Tasks</TabsTrigger>
              <TabsTrigger value="teams">Teams</TabsTrigger>
              <TabsTrigger value="files">Files</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">Overview content</TabsContent>
            <TabsContent value="tasks">Tasks content</TabsContent>
            <TabsContent value="teams">Teams content</TabsContent>
            <TabsContent value="files">Files content</TabsContent>
          </Tabs>
        </Section>

        <Section title="Modal, menu and toasts">
          <OverlayDemo />
        </Section>

        <Section title="Table">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Tasks</TableHeaderCell>
                <TableHeaderCell className="w-48">Progress</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {people.slice(0, 3).map((person, index) => (
                <TableRow key={person.id}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Avatar name={person.name} size="xs" />
                      {person.name}
                    </span>
                  </TableCell>
                  <TableCell>{10 + index}/16</TableCell>
                  <TableCell>
                    <Progress value={60 + index * 10} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>

        <div className="grid gap-6 md:grid-cols-3">
          <Section title="Loading">
            <div className="space-y-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Spinner />
            </div>
          </Section>
          <Section title="Empty">
            <EmptyState
              title="No projects yet"
              description="Projects you create or join will show up here."
              action={<Button size="sm">New project</Button>}
            />
          </Section>
          <Section title="Error">
            <ErrorState
              error={
                new ApiError({ message: 'Request failed.', status: 500, requestId: 'a1b2c3d4' })
              }
              onRetry={() => notify.info('Retry clicked')}
            />
          </Section>
        </div>
      </div>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <div className="space-y-4">{children}</div>
    </Card>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>
}

function LabeledProgress({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: 'primary' | 'success' | 'warning' | 'danger'
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span>{label}</span>
        <span className="text-muted">{value}%</span>
      </div>
      <Progress value={value} tone={tone} label={label} />
    </div>
  )
}

function DemoForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DemoValues>({
    resolver: zodResolver(demoSchema),
    defaultValues: { email: '', password: '', remember: true },
  })

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => notify.success(`Valid: ${values.email}`))}
      className="grid max-w-md gap-4"
    >
      <Field label="Email" error={errors.email?.message} required>
        <Input
          type="email"
          leadingIcon={<Mail />}
          placeholder="Your Email"
          {...register('email')}
        />
      </Field>
      <Field
        label="Password"
        error={errors.password?.message}
        hint="At least 8 characters."
        required
      >
        <Input
          type="password"
          leadingIcon={<Lock />}
          placeholder="Password"
          {...register('password')}
        />
      </Field>
      <Field label="Report type">
        <Select
          placeholder="Select Report Type"
          options={[
            { value: 'overview', label: 'Overview' },
            { value: 'project', label: 'Project' },
          ]}
        />
      </Field>
      <Field label="Note">
        <Textarea placeholder="Add Note" rows={3} />
      </Field>
      <div className="flex items-center justify-between">
        <Checkbox label="Remember Me" {...register('remember')} />
        <Select
          variant="pill"
          aria-label="Project filter"
          options={[
            { value: '1', label: 'Project 1' },
            { value: '2', label: 'Project 2' },
          ]}
        />
      </div>
      <Button type="submit" fullWidth>
        Log In
      </Button>
    </form>
  )
}

function OverlayDemo() {
  const [open, setOpen] = useState(false)

  return (
    <Row>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="New Task"
        description="Tab stays inside, Esc closes, focus returns to the button."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        <Field label="Task name">
          <Input placeholder="Creat Wireframes" />
        </Field>
      </Modal>

      <DropdownMenu
        align="start"
        trigger={
          <Button variant="secondary">
            Card actions <MoreVertical />
          </Button>
        }
      >
        <DropdownMenuItem icon={<Pencil />} onSelect={() => notify.info('Edit')}>
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<Trash2 />} destructive onSelect={() => notify.error('Deleted')}>
          Delete
        </DropdownMenuItem>
      </DropdownMenu>

      <Button variant="secondary" onClick={() => notify.success('Project created successfully.')}>
        Success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() => notify.error('Service unavailable.', 'Reference: a1b2c3d4')}
      >
        Error toast
      </Button>
    </Row>
  )
}

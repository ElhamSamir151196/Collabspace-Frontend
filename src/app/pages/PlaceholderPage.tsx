import { Construction } from 'lucide-react'
import { Card, EmptyState } from '@/components/ui'
import { PageHeader } from '@/app/layout/PageHeader'

/** Stands in for a page until its phase is built, so the navigation can be tested end to end. */
export function PlaceholderPage({
  title,
  phase,
  inTab = false,
}: {
  title: string
  phase: number
  /** Inside a page that already has a header (e.g. a project tab). */
  inTab?: boolean
}) {
  return (
    <>
      {!inTab && <PageHeader title={title} />}
      <Card>
        <EmptyState
          icon={<Construction />}
          title={`${title} is coming in Phase ${phase}`}
          description="The layout and navigation are ready; this page is built in its own phase."
        />
      </Card>
    </>
  )
}

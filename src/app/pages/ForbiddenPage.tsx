import { Lock } from 'lucide-react'
import { Link } from 'react-router'
import { Button, Card, EmptyState } from '@/components/ui'

export function ForbiddenPage() {
  return (
    <Card>
      <EmptyState
        icon={<Lock />}
        title="You don't have access to this page"
        description="Ask an administrator if you think you should."
        action={
          <Button asChild size="sm" variant="secondary">
            <Link to="/">Back to dashboard</Link>
          </Button>
        }
      />
    </Card>
  )
}

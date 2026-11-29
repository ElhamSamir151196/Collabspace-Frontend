import { Link } from 'react-router'

/** Small "View All" link in a card header; `label` names the destination for screen readers. */
export function ViewAllLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="text-xs font-medium text-primary hover:underline">
      View All<span className="sr-only"> {label}</span>
    </Link>
  )
}

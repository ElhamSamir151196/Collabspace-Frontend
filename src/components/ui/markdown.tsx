import ReactMarkdown from 'react-markdown'
import type { Components } from 'react-markdown'
import { cn } from '@/lib/utils'

// Compact styles for AI answers inside cards and chat bubbles.
const components: Components = {
  p: ({ node: _node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="mb-2 list-disc ps-5 last:mb-0" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="mb-2 list-decimal ps-5 last:mb-0" {...props} />,
  li: ({ node: _node, ...props }) => <li className="mb-0.5" {...props} />,
  strong: ({ node: _node, ...props }) => <strong className="font-semibold" {...props} />,
  h1: ({ node: _node, ...props }) => <p className="mb-1 font-semibold" {...props} />,
  h2: ({ node: _node, ...props }) => <p className="mb-1 font-semibold" {...props} />,
  h3: ({ node: _node, ...props }) => <p className="mb-1 font-semibold" {...props} />,
  a: ({ node: _node, children, ...props }) => (
    <a className="text-primary underline" target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ),
  code: ({ node: _node, ...props }) => (
    <code className="rounded bg-surface-muted px-1 py-0.5 text-[0.85em]" {...props} />
  ),
}

/**
 * Renders Markdown text (AI answers). Raw HTML in the text is not rendered,
 * so an answer can't inject markup or scripts into the page.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('text-sm break-words', className)}>
      <ReactMarkdown components={components} skipHtml>
        {children}
      </ReactMarkdown>
    </div>
  )
}

import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState } from 'react'
import { Input } from '@/components/ui'
import type { InputProps } from '@/components/ui/input'

/** Password field with a lock icon and a show / hide button. */
export function PasswordInput(props: Omit<InputProps, 'type' | 'leadingIcon' | 'trailing'>) {
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      leadingIcon={<Lock />}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="rounded-md p-2 text-subtle hover:text-foreground"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  )
}

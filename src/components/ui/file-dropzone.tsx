import { FileUp, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { cn } from '@/lib/utils'

export interface FileDropzoneProps {
  files: File[]
  onChange: (files: File[]) => void
  /** Lower-case extensions without the dot. */
  accept: readonly string[]
  maxFiles: number
  maxSizeMb: number
  label?: string
  disabled?: boolean
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase()
}

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/**
 * "Drag and drop files or click to upload". Checks type, size and count before upload
 * and lists the chosen files with a remove button. The control is a real file input,
 * so it works with the keyboard and screen readers.
 */
export function FileDropzone({
  files,
  onChange,
  accept,
  maxFiles,
  maxSizeMb,
  label = 'Drag and drop files or click to upload',
  disabled,
}: FileDropzoneProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [problems, setProblems] = useState<string[]>([])

  const add = (incoming: File[]) => {
    const errors: string[] = []
    const accepted: File[] = []
    for (const file of incoming) {
      if (!accept.includes(extensionOf(file.name))) {
        errors.push(`${file.name}: this file type is not allowed.`)
      } else if (file.size > maxSizeMb * 1024 * 1024) {
        errors.push(`${file.name}: larger than ${maxSizeMb} MB.`)
      } else if (
        files.some((existing) => existing.name === file.name && existing.size === file.size)
      ) {
        continue
      } else {
        accepted.push(file)
      }
    }
    const room = maxFiles - files.length
    if (accepted.length > room) {
      errors.push(`You can attach up to ${maxFiles} files.`)
      accepted.length = Math.max(0, room)
    }
    setProblems(errors)
    if (accepted.length > 0) onChange([...files, ...accepted])
  }

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    if (!disabled) add([...event.dataTransfer.files])
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Drag and drop is a mouse shortcut; keyboard and screen-reader users use the file
          input inside this label, so the drop handlers need no keyboard equivalent. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-4 py-5 text-center text-xs text-muted transition-colors',
          'has-[:focus-visible]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/20',
          dragging && 'border-primary bg-primary-soft',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <FileUp className="size-5" aria-hidden />
        <span>{label}</span>
        <span className="text-[11px] text-subtle">
          {maxFiles === 1
            ? `One file, up to ${maxSizeMb} MB`
            : `Up to ${maxFiles} files, ${maxSizeMb} MB each`}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          disabled={disabled}
          accept={accept.map((ext) => `.${ext}`).join(',')}
          className="sr-only"
          onChange={(event) => {
            add([...(event.target.files ?? [])])
            // Allow choosing the same file again after removing it.
            event.target.value = ''
          }}
        />
      </label>

      {problems.length > 0 && (
        <ul role="alert" className="text-xs text-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-1">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}`}
              className="flex items-center gap-2 rounded-md bg-surface-muted px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="text-muted">{humanSize(file.size)}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(files.filter((_, i) => i !== index))}
                className="rounded p-0.5 text-muted hover:text-danger"
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Alert, Button, FileDropzone, Modal } from '@/components/ui'
import { toApiError } from '@/lib/api/errors'
import { notify } from '@/lib/notify'
import type { FileOwner } from '../api'
import { ALLOWED_EXTENSIONS, MAX_FILE_SIZE_MB, MAX_FILES_PER_UPLOAD } from '../constants'
import { useUploadFiles } from '../hooks'

export interface UploadFilesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  owner: FileOwner
  title?: string
}

/** "Upload File +": pick or drop up to 10 files and send them in one request. */
export function UploadFilesModal({
  open,
  onOpenChange,
  owner,
  title = 'Upload Files',
}: UploadFilesModalProps) {
  const upload = useUploadFiles(owner)
  const [files, setFiles] = useState<File[]>([])

  const close = (next: boolean) => {
    if (upload.isPending) return
    if (!next) {
      setFiles([])
      upload.reset()
    }
    onOpenChange(next)
  }

  const error = upload.error ? toApiError(upload.error) : null
  // 422 errors are per file ("files.0"); show the first one.
  const errorMessage = error ? (Object.values(error.errors)[0]?.[0] ?? error.message) : null

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)} disabled={upload.isPending}>
            Cancel
          </Button>
          <Button
            disabled={files.length === 0}
            loading={upload.isPending}
            onClick={() =>
              upload.mutate(files, {
                onSuccess: ({ message }) => {
                  notify.success(message ?? 'Files uploaded.')
                  setFiles([])
                  onOpenChange(false)
                },
              })
            }
          >
            Upload {files.length > 0 ? `(${files.length})` : ''}
          </Button>
        </>
      }
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-3">
          {errorMessage}
        </Alert>
      )}
      <FileDropzone
        files={files}
        onChange={setFiles}
        accept={ALLOWED_EXTENSIONS}
        maxFiles={MAX_FILES_PER_UPLOAD}
        maxSizeMb={MAX_FILE_SIZE_MB}
        disabled={upload.isPending}
      />
    </Modal>
  )
}

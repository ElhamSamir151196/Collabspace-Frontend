import { zodResolver } from '@hookform/resolvers/zod'
import { Bot } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  ErrorState,
  Field,
  Input,
  PageLoader,
  Select,
} from '@/components/ui'
import type { AiModule } from '@/features/ai/types'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { useAiSettings, useUpdateAiSettings } from '../hooks'
import type { AiSettings, AiSettingsValues } from '../types'

const schema = z.object({
  enabled: z.boolean(),
  provider: z.string(),
  model: z
    .string()
    .trim()
    .max(100)
    .refine((v) => v === '' || /^[A-Za-z0-9._\-/]+$/.test(v), 'Letters, numbers, . _ - / only.'),
  allowed_modules: z.array(z.string()),
})

type FormValues = z.infer<typeof schema>

function toFormValues(settings: AiSettings): FormValues {
  return {
    enabled: settings.enabled,
    provider: settings.provider ?? '',
    model: settings.model ?? '',
    allowed_modules: settings.allowed_modules,
  }
}

/** /admin/ai-settings — ai.configure */
export function AiSettingsPage() {
  const settings = useAiSettings()

  return (
    <>
      <PageHeader title="AI settings" />
      {settings.error && !settings.data ? (
        <Card>
          <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
        </Card>
      ) : !settings.data ? (
        <PageLoader />
      ) : (
        <SettingsForm settings={settings.data} />
      )}
    </>
  )
}

function SettingsForm({ settings }: { settings: AiSettings }) {
  const save = useUpdateAiSettings()
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toFormValues(settings) })

  // After saving, the saved values are the new "clean" state.
  useEffect(() => reset(toFormValues(settings)), [settings, reset])

  const onSubmit = handleSubmit(async (values) => {
    // Only what changed (the API stores each key on its own).
    const body: AiSettingsValues = {}
    if (dirtyFields.enabled) body.enabled = values.enabled
    if (dirtyFields.provider) body.provider = values.provider || null
    if (dirtyFields.model) body.model = values.model || null
    if (dirtyFields.allowed_modules) body.allowed_modules = values.allowed_modules as AiModule[]
    try {
      const result = await save.mutateAsync(body)
      notify.success(result.message ?? 'AI settings saved.')
    } catch (error) {
      if (!applyServerErrors(error, setError, { 'allowed_modules.0': 'allowed_modules' })) {
        setError('root.server', { message: toApiError(error).message })
      }
    }
  })

  const providerOptions = settings.available_providers.map((name) => ({ value: name, label: name }))

  return (
    <form noValidate onSubmit={onSubmit} className="grid max-w-3xl gap-4">
      {errors.root?.server && <Alert tone="danger">{errors.root.server.message}</Alert>}

      <Card>
        <Controller
          control={control}
          name="enabled"
          render={({ field }) => (
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="ai-enabled-label"
                  className="flex items-center gap-2 text-base font-semibold"
                >
                  <Bot className="size-4 text-primary" aria-hidden /> AI assistant
                </h2>
                <p className="mt-1 text-sm text-muted">
                  When off, Ask AI, the assistant, project insights and meeting summaries are hidden
                  for everyone.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={field.value}
                aria-labelledby="ai-enabled-label"
                onClick={() => field.onChange(!field.value)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none',
                  field.value ? 'bg-primary' : 'bg-border',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'inline-block size-5 rounded-full bg-white shadow transition-transform',
                    field.value
                      ? 'translate-x-5.5 rtl:-translate-x-5.5'
                      : 'translate-x-0.5 rtl:-translate-x-0.5',
                  )}
                />
                <span className="sr-only">{field.value ? 'On' : 'Off'}</span>
              </button>
            </div>
          )}
        />
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Provider"
          error={errors.provider?.message}
          hint={`Empty uses the server default (${settings.default_provider}).`}
        >
          <Select
            placeholder={`Default (${settings.default_provider})`}
            options={providerOptions}
            {...register('provider')}
          />
        </Field>
        <Field
          label="Model"
          error={errors.model?.message}
          hint="Empty uses the provider's default model."
        >
          <Input placeholder="e.g. gemini-2.5-flash" {...register('model')} />
        </Field>
      </Card>

      <Card>
        <fieldset>
          <legend className="text-base font-semibold">Data the AI may read</legend>
          <p className="mt-1 mb-3 text-sm text-muted">
            Only these parts of the workspace are sent to the AI with a question.
          </p>
          <Controller
            control={control}
            name="allowed_modules"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-3">
                {settings.available_modules.map((module) => (
                  <Checkbox
                    key={module.value}
                    label={module.label}
                    checked={field.value.includes(module.value)}
                    onChange={(event) =>
                      field.onChange(
                        event.target.checked
                          ? [...field.value, module.value]
                          : field.value.filter((value) => value !== module.value),
                      )
                    }
                  />
                ))}
              </div>
            )}
          />
          {errors.allowed_modules && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {errors.allowed_modules.message}
            </p>
          )}
        </fieldset>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          disabled={!isDirty || save.isPending}
          onClick={() => reset(toFormValues(settings))}
        >
          Discard
        </Button>
        <Button type="submit" loading={save.isPending} disabled={!isDirty}>
          Save settings
        </Button>
      </div>
    </form>
  )
}

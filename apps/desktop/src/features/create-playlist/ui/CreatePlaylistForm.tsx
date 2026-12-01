import { Button, Checkbox, Input } from '@bitrate/ui-react'
import { Controller } from 'react-hook-form'
import { useFieldError } from '@/shared/i18n/useFieldError'
import { useT } from '@/shared/i18n/useT'
import { FormField } from '@/shared/ui/FormField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { useCreatePlaylistForm } from '../model/useCreatePlaylistForm'

export type CreatePlaylistFormProps = {
  /** Suggested in the title placeholder: "My playlist #4". */
  nextNumber: number
  onCancel: () => void
}

/** The design's `New playlist` card: title, description, visibility, Create and Cancel. */
export const CreatePlaylistForm = ({ nextNumber, onCancel }: CreatePlaylistFormProps) => {
  const t = useT()
  const fieldError = useFieldError()
  const { form, create, onSubmit } = useCreatePlaylistForm()
  const { errors } = form.formState

  return (
    <form
      aria-labelledby="new-playlist-heading"
      className="flex w-full max-w-[460px] flex-col gap-4 rounded-2xl border border-border bg-card p-5"
      noValidate
      onSubmit={onSubmit}
    >
      <h2 className="font-display font-semibold text-foreground text-lg" id="new-playlist-heading">
        {t('library.form.heading')}
      </h2>
      <FormField
        error={fieldError(errors.title)}
        id="playlist-title"
        label={t('library.form.title')}
      >
        <Input
          autoFocus
          placeholder={t('library.form.titlePlaceholder', { number: nextNumber })}
          {...form.register('title')}
        />
      </FormField>
      <FormField
        error={fieldError(errors.description)}
        id="playlist-description"
        label={t('library.form.description')}
      >
        <Input
          placeholder={t('library.form.descriptionPlaceholder')}
          {...form.register('description')}
        />
      </FormField>
      <Controller
        control={form.control}
        name="isPublic"
        render={({ field }) => (
          <label
            className="flex items-center gap-3 text-foreground text-sm"
            htmlFor="playlist-public"
          >
            <Checkbox
              checked={field.value}
              id="playlist-public"
              onCheckedChange={(value) => field.onChange(value === true)}
            />
            {t('library.form.public')}
          </label>
        )}
      />
      <div className="flex items-center gap-2">
        <SubmitButton className="w-auto px-4" pending={create.isPending}>
          {t('library.form.submit')}
        </SubmitButton>
        <Button onClick={onCancel} type="button" variant="ghost">
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  )
}

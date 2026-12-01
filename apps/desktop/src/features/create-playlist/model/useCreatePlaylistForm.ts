import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreatePlaylist } from '@/entities/playlist/api/useCreatePlaylist'
import { ROUTES } from '@/shared/config/routes'
import type { MessageKey } from '@/shared/i18n/types'

/** The API's limits for a playlist's title and description. */
const TITLE_MAX = 100
const DESCRIPTION_MAX = 300

const message = (key: MessageKey) => key

const playlistSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, message('library.form.titleRequired'))
    .max(TITLE_MAX, message('library.form.titleTooLong')),
  description: z.string().trim().max(DESCRIPTION_MAX, message('library.form.descriptionTooLong')),
  isPublic: z.boolean(),
})

export type CreatePlaylistValues = z.infer<typeof playlistSchema>

/** The `New playlist` form: creates the playlist and opens it. */
export const useCreatePlaylistForm = () => {
  const navigate = useNavigate()
  const create = useCreatePlaylist()
  const form = useForm<CreatePlaylistValues>({
    resolver: zodResolver(playlistSchema),
    defaultValues: { title: '', description: '', isPublic: true },
  })

  const onSubmit = form.handleSubmit(({ title, description, isPublic }) =>
    create.mutate(
      { title, description: description || undefined, isPublic },
      { onSuccess: (playlist) => void navigate({ href: ROUTES.playlist(playlist.id) }) },
    ),
  )

  return { form, create, onSubmit }
}

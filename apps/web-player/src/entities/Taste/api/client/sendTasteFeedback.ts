import type { TasteFeedback } from '@/entities/Taste/model/tasteFeedback'
import { clientFetchClient } from '@/shared/api/client'
import { ensureOkResponse } from '@/shared/api/errors'

const request = (input: TasteFeedback) => {
  if (input.feedback === 'notInterested') {
    const path = '/api/v1/me/taste/not-interested/{kind}/{id}'
    const init = { params: { path: { id: input.id, kind: input.kind } } }
    return input.isUndo
      ? clientFetchClient.DELETE(path, init)
      : clientFetchClient.PUT(path, init)
  }
  const path = '/api/v1/me/taste/exclusions/{kind}/{id}'
  const init = { params: { path: { id: input.id, kind: input.kind } } }
  return input.isUndo
    ? clientFetchClient.DELETE(path, init)
    : clientFetchClient.PUT(path, init)
}

/** Saves the feedback, or takes it back. */
export const sendTasteFeedback = async (input: TasteFeedback) => {
  const { response } = await request(input)
  ensureOkResponse(response, 'Failed to save taste feedback')
}

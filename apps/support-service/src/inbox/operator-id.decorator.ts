import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'

/** Header the operator API names the acting operator in. */
const OPERATOR_ID_HEADER = 'x-operator-id'

/** The acting operator; a custom decorator because Nest's `@Headers()` takes no pipes. */
export const OperatorId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<Request>().get(OPERATOR_ID_HEADER),
)

import type { paths as NotificationPaths } from './notifications-v1'
import type { components, paths } from './v1'

/** Everything behind the API's address. `never`, so nothing compiles, if both declare one path. */
export type ApiPaths = keyof paths & keyof NotificationPaths extends never
  ? paths & NotificationPaths
  : never
export type ApiSchemas = components['schemas']

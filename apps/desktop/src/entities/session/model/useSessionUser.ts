import { useQuery } from '@tanstack/react-query'
import { sessionQuery } from '../api/sessionQuery'

/** The signed-in listener inside the shell, where the route guard has already confirmed one. */
export const useSessionUser = () => useQuery(sessionQuery).data ?? null

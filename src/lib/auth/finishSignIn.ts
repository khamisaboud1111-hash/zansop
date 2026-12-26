import { safeReturnPath } from './navigation'

/** A full navigation uses the server-issued session cookie, not a prefetched guest redirect. */
export function finishSignIn(destination: string) {
  window.location.replace(safeReturnPath(destination) || '/')
}

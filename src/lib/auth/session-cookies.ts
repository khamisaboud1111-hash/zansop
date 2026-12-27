/** @supabase/ssr stores its session in a project-scoped cookie, optionally
 * split into numbered chunks. Never clear another service's cookie. */
export function sessionCookiePrefix(supabaseUrl: string) {
  return 'sb-' + new URL(supabaseUrl).hostname.split('.')[0] + '-auth-token'
}
export function isSessionCookie(name: string, prefix: string) {
  if(name===prefix)return true
  if(!name.startsWith(prefix+'.'))return false
  return /^\d+$/.test(name.slice(prefix.length+1))
}

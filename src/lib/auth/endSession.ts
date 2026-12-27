/** Clear the server/browser session and leave the old app/cache before login.
 * A full document navigation prevents reusing prefetched authenticated routes. */
export async function endSession() {
  const response=await fetch('/api/auth/signout',{method:'POST',credentials:'same-origin',cache:'no-store'})
  if(!response.ok)throw new Error('Could not sign out')
  window.location.replace('/welcome')
}

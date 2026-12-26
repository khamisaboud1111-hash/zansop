export type MapPoint = { lat: number; lng: number }
export function checkedPoint(lat: unknown, lng: unknown): MapPoint | null {
  if (lat === null || lat === undefined || lng === null || lng === undefined || lat === '' || lng === '') return null
  const y = Number(lat), x = Number(lng)
  return Number.isFinite(y) && Number.isFinite(x) && Math.abs(y) <= 90 && Math.abs(x) <= 180
    ? {lat:y, lng:x} : null
}
/** Supabase's geography columns may serialize as EWKB hex instead of GeoJSON. */
export function readMapPoint(value: unknown): MapPoint | null {
  if (value && typeof value === 'object' && 'coordinates' in value) {
    const coords = value.coordinates
    if (Array.isArray(coords)) return checkedPoint(coords[1], coords[0])
  }
  if (typeof value !== 'string') return null
  const hex = value.replace(/^\\x/, '')
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0 || hex.length < 42) return null
  try {
    const bytes = new Uint8Array(hex.match(/../g)!.map(part=>parseInt(part,16)))
    const view = new DataView(bytes.buffer)
    if (bytes[0] !== 0 && bytes[0] !== 1) return null
    const little = bytes[0] === 1
    const kind = view.getUint32(1,little)
    if ((kind & 0x0fffffff) !== 1) return null
    const start = (kind & 0x20000000) !== 0 ? 9 : 5
    return checkedPoint(view.getFloat64(start+8,little), view.getFloat64(start,little))
  } catch { return null }
}

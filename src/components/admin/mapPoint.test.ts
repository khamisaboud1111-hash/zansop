import { describe, expect, it } from 'vitest'
import { checkedPoint, readMapPoint } from './mapPoint'
describe('admin delivery coordinates',()=>{
  it('accepts GeoJSON and valid zero coordinates',()=>{
    expect(readMapPoint({type:'Point',coordinates:[0,-6.1]})).toEqual({lat:-6.1,lng:0})
    expect(checkedPoint(null,0)).toBeNull()
  })
  it('decodes WKB and EWKB from PostGIS',()=>{
    const point=new Uint8Array(25)
    const view=new DataView(point.buffer)
    point[0]=1
    view.setUint32(1,0x20000001,true)
    view.setUint32(5,4326,true)
    view.setFloat64(9,39.2,true)
    view.setFloat64(17,-6.16,true)
    const hex=Array.from(point).map(b=>b.toString(16).padStart(2,'0')).join('')
    expect(readMapPoint(hex)).toEqual({lng:39.2,lat:-6.16})
  })
  it('rejects malformed or out-of-range positions',()=>{
    expect(readMapPoint('garbage')).toBeNull()
    expect(readMapPoint({coordinates:[190,1]})).toBeNull()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { readAdminPages, useAdminQuery } from './useAdminQuery'
describe('admin reads', () => {
  it('collects all pages and stops only on a short page', async () => {
    const q=vi.fn().mockResolvedValueOnce({data:[1,2],error:null}).mockResolvedValueOnce({data:[3],error:null})
    expect(await readAdminPages(q,2)).toEqual({data:[1,2,3],error:null})
    expect(q.mock.calls).toEqual([[0,1],[2,3]])
  })
  it('never publishes truncated results after a later page fails',async()=>{
    const q=vi.fn().mockResolvedValueOnce({data:[1,2],error:null}).mockResolvedValueOnce({data:null,error:{message:'failure'}})
    expect(await readAdminPages(q,2)).toEqual({data:null,error:{message:'failure'}})
  })
  it('ignores late responses from the previously selected filter',async()=>{
    let resolveFirst:(value:{data:number[],error:null})=>void=()=>{}
    const first=()=>new Promise<{data:number[],error:null}>(resolve=>{resolveFirst=resolve})
    const second=async()=>({data:[2],error:null})
    const {result,rerender}=renderHook(({fn})=>useAdminQuery(fn),{initialProps:{fn:first}})
    rerender({fn:second})
    await waitFor(()=>expect(result.current.rows).toEqual([2]))
    await act(async()=>resolveFirst({data:[1],error:null}))
    expect(result.current.rows).toEqual([2])
  })
})

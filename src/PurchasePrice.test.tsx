// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react'
import {PurchasePrice} from './PurchasePrice'
const api=vi.hoisted(()=>({update:vi.fn(),eq:vi.fn(),single:vi.fn()}))
vi.mock('./lib/supabase',()=>({supabase:{from:()=>({update:(v:unknown)=>{api.update(v);const chain={eq:(...a:unknown[])=>{api.eq(...a);return chain},select:()=>chain,single:api.single};return chain}})}}))
afterEach(()=>{cleanup();vi.clearAllMocks()})
it.each([false,true])('edits only the selected wine and returns in place even if refresh fails (%s)',async(failure)=>{
 api.single.mockResolvedValue({data:{id:'line-a'},error:null});const refresh=failure?vi.fn().mockRejectedValue(new Error('offline')):vi.fn().mockResolvedValue(undefined);const notice=vi.fn();render(<PurchasePrice item={{id:'line-a',purchaseId:'purchase',wineId:'wine-a',quantity:3,unitPrice:null,totalCost:null,currentValue:null}} wineName="Riesling" householdId="h" onSaved={refresh} onNotice={notice}/>);fireEvent.click(screen.getByRole('button',{name:/Set bottle price/}));fireEvent.change(screen.getByLabelText(/Price per bottle/),{target:{value:'12.50'}});fireEvent.submit(document.querySelector('form')!);await waitFor(()=>expect(document.querySelector('form')).toBeNull());expect(api.update).toHaveBeenCalledExactlyOnceWith({unit_price:12.5,total_cost:37.5});expect(api.eq).toHaveBeenCalledWith('id','line-a');expect(api.eq).toHaveBeenCalledWith('household_id','h');expect(notice).toHaveBeenCalledWith(failure?'Saved, but the screen could not refresh.':'Wine price saved.',failure?'warning':'success')
})
it('keeps entered price on failure and can cancel without a mutation',async()=>{
 api.single.mockResolvedValue({error:new Error('offline')});render(<PurchasePrice item={{id:'a',purchaseId:'p',wineId:'w',quantity:1,unitPrice:10,totalCost:10,currentValue:null}} wineName="Wine" householdId="h" onSaved={async()=>{}} onNotice={()=>{}}/>);fireEvent.click(screen.getByRole('button',{name:/Change bottle price/}));fireEvent.change(screen.getByLabelText(/Price per bottle/),{target:{value:'15'}});fireEvent.submit(document.querySelector('form')!);await screen.findByRole('alert');expect((screen.getByLabelText(/Price per bottle/) as HTMLInputElement).value).toBe('15');fireEvent.click(screen.getByRole('button',{name:'Cancel'}));expect(api.update).toHaveBeenCalledOnce()
})

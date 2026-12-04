// Enrichment is external data. Validate it before it reaches React or Use Info.
export type WineInfoMatch={conflict_data:{conflicts:string[]};sources:{source_name:string;source_url:string}[];id:string;status:string;confidence:string;match_type:string;match_explanation:string;proposed_data:Record<string,unknown>}
const record=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value)
const scalar=(value:unknown)=>typeof value==='string'||typeof value==='number'||typeof value==='boolean'
export function readWineInfoResponse(value:unknown):WineInfoMatch{
 if(!record(value)||!record(value.attempt))throw new Error('Invalid wine information')
 const a=value.attempt
 if(typeof a.id!=='string'||!a.id||!['ready_for_review','no_match'].includes(String(a.status))||!record(a.proposed_data))throw new Error('Invalid wine information')
 if(a.status==='ready_for_review'&&(!['high','medium','low','none'].includes(String(a.confidence))||!['exact','general','inferred','ambiguous','none'].includes(String(a.match_type))))throw new Error('Invalid wine match')
 if(a.match_explanation!=null&&typeof a.match_explanation!=='string')throw new Error('Invalid explanation')
 for(const v of Object.values(a.proposed_data))if(v!=null&&!scalar(v)&&!(Array.isArray(v)&&v.every(scalar)))throw new Error('Invalid wine fields')
 const raw=record(a.conflict_data)?a.conflict_data.conflicts:undefined
 if(a.conflict_data!=null&&!record(a.conflict_data)||raw!=null&&!Array.isArray(raw))throw new Error('Invalid conflicts')
 const conflicts=(raw??[]) as unknown[]
 const text=conflicts.map(c=>{
  if(typeof c==='string')return c
  if(!record(c)||typeof c.field!=='string'||typeof c.reason!=='string'||c.existing!=null&&!scalar(c.existing)||c.online!=null&&!scalar(c.online))throw new Error('Invalid conflict')
  return `${c.field.replaceAll('_',' ')}: ${c.existing??'Not specified'} → ${c.online??'Not specified'}. ${c.reason}`
 })
 if(value.sources!=null&&!Array.isArray(value.sources))throw new Error('Invalid sources')
 const sources:WineInfoMatch['sources']=[]
 for(const source of (value.sources??[]) as unknown[]){
  if(!record(source)||typeof source.source_name!=='string'||typeof source.source_url!=='string')throw new Error('Invalid source')
  try{const url=new URL(source.source_url);if(['https:','http:'].includes(url.protocol))sources.push({source_name:source.source_name,source_url:url.href})}catch{/* Ignore unusable links. */}
 }
 return {id:a.id,status:String(a.status),confidence:String(a.confidence??'none'),match_type:String(a.match_type??'none'),match_explanation:String(a.match_explanation??''),proposed_data:a.proposed_data,conflict_data:{conflicts:text},sources}
}

/** Experimental, framework-independent engine. Phase 0 fixtures are not the final public schema. */
import Ajv from "ajv";
export type NodeType="start"|"action"|"decision"|"checkpoint"|"end";
export type Item={id:string;label:string;required:boolean};
export type Option={id:string;label:string};
export type WorkflowNode={id:string;type:NodeType;label:string;contentFile?:string;checklist?:Item[];options?:Option[]};
export type WorkflowEdge={id:string;source:string;target:string;option?:string};
export type Workflow={id:string;schemaVersion:1;version:string;progressVersion:number;title:string;summary:string;domain:string;estimatedMinutes:number;aliases:string[];entryNode:string;nodes:WorkflowNode[];edges:WorkflowEdge[]};
const id={type:"string",pattern:"^[a-z][a-z0-9-]{0,63}$"};
const text={type:"string",minLength:1,maxLength:500};
const item={type:"object",additionalProperties:false,required:["id","label","required"],properties:{id,label:text,required:{type:"boolean"}}};
const option={type:"object",additionalProperties:false,required:["id","label"],properties:{id,label:text}};
export const experimentalSchema={type:"object",additionalProperties:false,
 required:["id","schemaVersion","version","progressVersion","title","summary","domain","estimatedMinutes","aliases","entryNode","nodes","edges"],
 properties:{id,schemaVersion:{const:1},version:{type:"string",pattern:"^\\d+\\.\\d+\\.\\d+$"},progressVersion:{type:"integer",minimum:1},title:text,summary:text,domain:{enum:["ai","development","content-creation"]},estimatedMinutes:{type:"integer",minimum:1},aliases:{type:"array",items:text},entryNode:id,
 nodes:{type:"array",minItems:2,maxItems:100,items:{type:"object",additionalProperties:false,required:["id","type","label"],properties:{id,type:{enum:["start","action","decision","checkpoint","end"]},label:text,contentFile:{type:"string",pattern:"^[a-z][a-z0-9-]{0,63}\\.mdx$"},checklist:{type:"array",items:item},options:{type:"array",items:option}}}},
 edges:{type:"array",minItems:1,items:{type:"object",additionalProperties:false,required:["id","source","target"],properties:{id,source:id,target:id,option:id}}}}};
const validate=new Ajv({strict:true,allErrors:true}).compile(experimentalSchema);
function assert(condition:unknown,message:string):asserts condition { if(!condition) throw new Error(message); }
export function nodeOf(w:Workflow,id:string){const n=w.nodes.find(n=>n.id===id);assert(n,"Unknown node: "+id);return n}
export function outgoing(w:Workflow,id:string){return w.edges.filter(e=>e.source===id)}
function unique(xs:string[]){return new Set(xs).size===xs.length}
export function validateWorkflow(raw:unknown):Workflow {
 if(!validate(raw)) throw new Error("Schema: "+JSON.stringify(validate.errors));
 const w=raw as unknown as Workflow;
 assert(unique(w.nodes.map(n=>n.id)),"Duplicate node ID");assert(unique(w.edges.map(e=>e.id)),"Duplicate edge ID");
 const starts=w.nodes.filter(n=>n.type==="start");assert(starts.length===1 && starts[0].id===w.entryNode,"Exactly one entry start required");
 assert(w.nodes.some(n=>n.type==="end"),"At least one end required");
 for(const e of w.edges){nodeOf(w,e.source);nodeOf(w,e.target);assert(e.target!==w.entryNode,"Start cannot have an incoming edge")}
 for(const n of w.nodes){
  const edges=outgoing(w,n.id);
  if(n.type==="end")assert(edges.length===0,"End cannot have outgoing edges");
  else if(n.type==="decision"){
   const opts=n.options??[];assert(opts.length>=2&&unique(opts.map(o=>o.id)),"Decision needs two or more unique options");
   assert(edges.length===opts.length&&opts.every(o=>edges.filter(e=>e.option===o.id).length===1),"Each decision option needs exactly one outgoing edge");
  }else assert(edges.length===1&&edges[0].option===undefined,"Non-decision node needs one unconditional edge");
  assert(n.type==="decision"||!n.options?.length,"Options allowed only on decision");
  assert(!n.checklist?.length||["action","checkpoint"].includes(n.type),"Checklist allowed only for action/checkpoint");
  assert(unique((n.checklist??[]).map(i=>i.id)),"Duplicate checklist item");
  if(!["start","end"].includes(n.type))assert(n.contentFile,"Missing step content file");
 }
 const visiting=new Set<string>(),visited=new Set<string>();
 function visit(id:string){assert(!visiting.has(id),"Cycle detected");if(visited.has(id))return;visiting.add(id);for(const e of outgoing(w,id))visit(e.target);visiting.delete(id);visited.add(id)}
 visit(w.entryNode);assert(visited.size===w.nodes.length,"Unreachable nodes");
 return w;
}
export type Session={storageVersion:1;workflowId:string;workflowVersion:string;progressVersion:number;status:"in-progress"|"completed";activeNodeId:string;completedNodeIds:string[];decisions:Record<string,string>;checklist:Record<string,boolean>;checkpoints:Record<string,boolean>};
export type Action={type:"toggle";nodeId:string;itemId:string;checked:boolean}|{type:"confirm";nodeId:string;checked:boolean}|{type:"complete";nodeId:string}|{type:"choose";nodeId:string;optionId:string};
const isTask=(n:WorkflowNode)=>n.type!=="start"&&n.type!=="end";
export function selectedPath(w:Workflow,decisions:Record<string,string>):string[]{
 const result=[w.entryNode];let id=w.entryNode;
 while(nodeOf(w,id).type!=="end"){
  const n=nodeOf(w,id),edges=outgoing(w,id);
  const e=n.type==="decision"?edges.find(e=>e.option===decisions[id]):edges[0];
  if(!e)break;id=e.target;assert(!result.includes(id),"Cycle in selected path");result.push(id);
 }return result;
}
function statusAt(w:Workflow,id:string):Session["status"]{return nodeOf(w,id).type==="end"?"completed":"in-progress"}
export function start(w:Workflow):Session{
 const active=outgoing(w,w.entryNode)[0].target;
 return {storageVersion:1,workflowId:w.id,workflowVersion:w.version,progressVersion:w.progressVersion,status:statusAt(w,active),activeNodeId:active,completedNodeIds:[],decisions:{},checklist:{},checkpoints:{}};
}
export const itemKey=(nodeId:string,itemId:string)=>nodeId+"."+itemId;
export function canComplete(w:Workflow,s:Session,id:string):boolean{
 const n=nodeOf(w,id);return s.status==="in-progress"&&id===s.activeNodeId&&["action","checkpoint"].includes(n.type)&&
 (n.checklist??[]).every(i=>!i.required||s.checklist[itemKey(id,i.id)]===true)&&
 (n.type!=="checkpoint"||s.checkpoints[id]===true);
}
export function transition(w:Workflow,s:Session,a:Action):Session{
 const n=nodeOf(w,a.nodeId);
 if(a.type==="choose"){
  assert(n.type==="decision","Not a decision node");const edge=outgoing(w,n.id).find(e=>e.option===a.optionId);assert(edge,"Unknown option");
  const path=selectedPath(w,s.decisions);const index=path.indexOf(n.id);
  assert(index>=0&&(s.activeNodeId===n.id||s.completedNodeIds.includes(n.id)),"Decision not reached");
  if(s.decisions[n.id]===a.optionId&&s.completedNodeIds.includes(n.id))return s;
  const prefix=new Set(path.slice(0,index));
  const decisions=Object.fromEntries(Object.entries(s.decisions).filter(([id])=>prefix.has(id)));
  decisions[n.id]=a.optionId;
  const completed=[...s.completedNodeIds.filter(id=>prefix.has(id)),n.id];
  return {...s,status:statusAt(w,edge.target),activeNodeId:edge.target,completedNodeIds:completed,decisions,
   checklist:Object.fromEntries(Object.entries(s.checklist).filter(([key])=>prefix.has(key.split(".")[0]))),
   checkpoints:Object.fromEntries(Object.entries(s.checkpoints).filter(([id])=>prefix.has(id)))};
 }
 assert(s.status==="in-progress"&&a.nodeId===s.activeNodeId,"Only the active node can change execution state");
 if(a.type==="toggle"){
  assert(n.checklist?.some(i=>i.id===a.itemId),"Unknown checklist item");
  return {...s,checklist:{...s.checklist,[itemKey(n.id,a.itemId)]:a.checked}};
 }
 if(a.type==="confirm"){
  assert(n.type==="checkpoint","Not a checkpoint");return {...s,checkpoints:{...s.checkpoints,[n.id]:a.checked}};
 }
 assert(canComplete(w,s,n.id),"Required checklist/checkpoint unfinished");
 const target=outgoing(w,n.id)[0].target;
 return {...s,activeNodeId:target,status:statusAt(w,target),completedNodeIds:[...s.completedNodeIds,n.id]};
}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);
export function restore(w:Workflow,raw:unknown):Session{
 assert(record(raw),"Invalid session");
 assert(raw.storageVersion===1&&raw.workflowId===w.id&&raw.progressVersion===w.progressVersion,"Incompatible progress version");
 assert(typeof raw.workflowVersion==="string","Missing saved workflow version");
 assert(typeof raw.activeNodeId==="string"&&Array.isArray(raw.completedNodeIds)&&raw.completedNodeIds.every(x=>typeof x==="string"),"Invalid progress IDs");
 assert(record(raw.decisions)&&record(raw.checklist)&&record(raw.checkpoints),"Invalid saved maps");
 const s=raw as unknown as Session;const active=nodeOf(w,s.activeNodeId);
 assert(active.type!=="start"&&(s.status==="in-progress"||s.status==="completed")&&s.status===statusAt(w,active.id),"Incorrect active/status state");
 const path=selectedPath(w,s.decisions),position=path.indexOf(active.id);
 assert(position>=0,"Active node not on selected path");
 const expected=path.slice(0,position).filter(id=>isTask(nodeOf(w,id)));
 assert(JSON.stringify(s.completedNodeIds)===JSON.stringify(expected),"Invalid completed path");
 for(const [id,o] of Object.entries(s.decisions))assert(expected.includes(id)&&nodeOf(w,id).type==="decision"&&outgoing(w,id).some(e=>e.option===o),"Invalid saved decision");
 const allowed=new Set([...expected,active.id]);
 for(const [key,value] of Object.entries(s.checklist)){
  const [id,item,...extra]=key.split(".");assert(!extra.length&&allowed.has(id)&&typeof value==="boolean"&&nodeOf(w,id).checklist?.some(i=>i.id===item),"Invalid checklist state");
 }
 for(const [id,value] of Object.entries(s.checkpoints))assert(allowed.has(id)&&nodeOf(w,id).type==="checkpoint"&&typeof value==="boolean","Invalid checkpoint state");
 for(const id of expected){const n=nodeOf(w,id);assert((n.checklist??[]).every(i=>!i.required||s.checklist[itemKey(id,i.id)]===true),"Missing required checklist");assert(n.type!=="checkpoint"||s.checkpoints[id]===true,"Unconfirmed checkpoint")}
 return {...s,workflowVersion:w.version};
}

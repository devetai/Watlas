/** Build-time structural and semantic validation; intentionally not imported by client components. */
import Ajv from "ajv";
import {nodeOf,outgoing,type Workflow} from "./engine";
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
   assert(unique(edges.map(e=>e.target)),"Decision options must have distinct targets in the Phase 0 graph");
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

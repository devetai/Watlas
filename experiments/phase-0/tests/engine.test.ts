import { describe,it,expect } from "vitest";
import { readFileSync } from "node:fs";
import {start,transition,canComplete,restore,selectedPath,type Workflow,type Session} from "../src/lib/engine";
import {validateWorkflow} from "../src/lib/validation";
import {makeSearch,readSearch} from "../src/lib/search";
import {readProgress,saveProgress} from "../src/lib/storage";
import {layout} from "../src/lib/layout";
import {parseRestricted} from "../src/lib/restricted-content";
const fixture=(id="ai-assisted-development")=>JSON.parse(readFileSync("fixtures/"+id+"/workflow.json","utf8")) as Workflow;
const w=validateWorkflow(fixture());const linear=validateWorkflow(fixture("technical-blog"));
const toggle=(w:Workflow,s:Session,nodeId:string,itemId:string)=>transition(w,s,{type:"toggle",nodeId,itemId,checked:true});
const complete=(w:Workflow,s:Session,nodeId:string)=>transition(w,s,{type:"complete",nodeId});
function decision(){let s=start(w);s=toggle(w,s,"requirements","goal");s=toggle(w,s,"requirements","criteria");return complete(w,s,"requirements")}
function simple(){return transition(w,decision(),{type:"choose",nodeId:"complexity",optionId:"simple"})}
function complex(){return transition(w,decision(),{type:"choose",nodeId:"complexity",optionId:"complex"})}
describe("structural and semantic validation",()=>{
 it("accepts both fixtures",()=>{expect(validateWorkflow(fixture()).nodes.length).toBe(7);expect(validateWorkflow(fixture("technical-blog")).nodes.length).toBe(4)});
 it("rejects malformed versions",()=>{const bad=fixture();bad.version="unknown";expect(()=>validateWorkflow(bad)).toThrow(/Schema/)});
 it("rejects duplicate node IDs",()=>{const bad=fixture();bad.nodes.push({...bad.nodes[0]});expect(()=>validateWorkflow(bad)).toThrow(/Duplicate node/)});
 it("rejects duplicate edge IDs",()=>{const bad=fixture();bad.edges[1].id=bad.edges[0].id;expect(()=>validateWorkflow(bad)).toThrow(/Duplicate edge/)});
 it("rejects missing edge references",()=>{const bad=fixture();bad.edges[0].target="missing";expect(()=>validateWorkflow(bad)).toThrow(/Unknown node/)});
 it("rejects parallel decision edges to one destination",()=>{const bad=fixture();const simple=bad.edges.find(e=>e.option==="simple")!;bad.edges.find(e=>e.option==="complex")!.target=simple.target;expect(()=>validateWorkflow(bad)).toThrow(/distinct targets/)});
 it("rejects missing decision mapping",()=>{const bad=fixture();bad.edges=bad.edges.filter(e=>e.option!=="simple");expect(()=>validateWorkflow(bad)).toThrow(/Decision|decision/)});
 it("rejects cyclic graph",()=>{const bad=fixture();bad.edges.find(e=>e.source==="review")!.target="complexity";expect(()=>validateWorkflow(bad)).toThrow(/Cycle/)});
 it("rejects unreachable node",()=>{const bad=fixture();bad.nodes.push({id:"orphan",type:"end",label:"Orphan"});expect(()=>validateWorkflow(bad)).toThrow(/Unreachable/)});
 it("rejects end with outgoing edge",()=>{const bad=fixture();bad.edges.push({id:"bad",source:"end",target:"requirements"});expect(()=>validateWorkflow(bad)).toThrow(/End cannot/)});
 it("rejects traversal in content file",()=>{const bad=fixture();bad.nodes[1].contentFile="../private.mdx";expect(()=>validateWorkflow(bad)).toThrow(/Schema/)});
});
describe("workflow transitions",()=>{
 it("starts at first actionable node",()=>{expect(start(w).activeNodeId).toBe("requirements")});
 it("enforces required checklist",()=>{const s=start(w);expect(canComplete(w,s,"requirements")).toBe(false);expect(()=>complete(w,s,"requirements")).toThrow(/Required/)});
 it("rejects completing a future node",()=>{expect(()=>complete(w,start(w),"implementation")).toThrow(/active node/)});
 it("does not mutate previous state",()=>{const s=start(w);const next=toggle(w,s,"requirements","goal");expect(s.checklist).toEqual({});expect(next.checklist["requirements.goal"]).toBe(true)});
 it("selects complex branch",()=>{expect(complex().activeNodeId).toBe("planning")});
 it("selects simple branch",()=>{expect(simple().activeNodeId).toBe("implementation");expect(selectedPath(w,simple().decisions)).not.toContain("planning")});
 it("invalidates converged downstream progress after changing branch",()=>{
  let s=complex();s=toggle(w,s,"planning","plan");s=complete(w,s,"planning");s=toggle(w,s,"implementation","scope");s=complete(w,s,"implementation");
  s=transition(w,s,{type:"confirm",nodeId:"review",checked:true});
  const changed=transition(w,s,{type:"choose",nodeId:"complexity",optionId:"simple"});
  expect(changed.activeNodeId).toBe("implementation");expect(changed.completedNodeIds).toEqual(["requirements","complexity"]);
  expect(changed.checklist).toEqual({"requirements.goal":true,"requirements.criteria":true});expect(changed.checkpoints).toEqual({});
 });
 it("does not reset when selecting the same earlier option",()=>{const s=complex();expect(transition(w,s,{type:"choose",nodeId:"complexity",optionId:"complex"})).toBe(s)});
 it("rejects unknown/unreached decisions",()=>{expect(()=>transition(w,start(w),{type:"choose",nodeId:"complexity",optionId:"simple"})).toThrow(/not reached/)});
 it("enforces checkpoint before completing",()=>{let s=simple();s=toggle(w,s,"implementation","scope");s=complete(w,s,"implementation");expect(canComplete(w,s,"review")).toBe(false);expect(()=>complete(w,s,"review")).toThrow();s=transition(w,s,{type:"confirm",nodeId:"review",checked:true});s=complete(w,s,"review");expect(s.status).toBe("completed");expect(s.activeNodeId).toBe("end");expect(restore(w,s)).toEqual(s)});
 it("completes linear workflow",()=>{let s=start(linear);s=toggle(linear,s,"outline","outline");s=complete(linear,s,"outline");s=complete(linear,s,"draft");expect(s.status).toBe("completed")});
 it("rejects forged restored progress",()=>{const s=start(w);expect(()=>restore(w,{...s,completedNodeIds:["implementation"]})).toThrow(/completed path/)});
 it("canonicalizes restored session to known fields",()=>{const s=start(w);const extra={...s,secret:"untrusted extra"};expect(restore(w,extra)).toEqual(s);expect(Object.keys(restore(w,extra))).not.toContain("secret")});
 it("rejects incompatible restore version",()=>{expect(()=>restore(w,{...start(w),progressVersion:2})).toThrow(/version/)});
 it("preserves progress on compatible text-only version updates",()=>{const updated={...w,version:"0.0.2"};expect(restore(updated,complex()).workflowVersion).toBe("0.0.2")});
});
describe("restricted content",()=>{
 it("accepts safe Markdown and declared component",()=>{const blocks=parseRestricted("## Mục tiêu\n\n<Tip title=\"Lưu ý\">\nNội dung\n</Tip>");expect(blocks[1]).toMatchObject({type:"component",name:"Tip",title:"Lưu ý"})});
 it.each(["import fs from 'node:fs'","export const x = 1","{process.env.SECRET}","<script>alert(1)</script>","<Tip onClick={foo}>Nội dung</Tip>","<Other>foo</Other>","[bad](javascript:alert)","<img src=\"x\" />","<Tip {...props} />"])("rejects executable or unsafe input: %s",(source)=>expect(()=>parseRestricted(source)).toThrow());
});
describe("integration adapters",()=>{
 it("search finds Vietnamese text with and without accents",()=>{const index=readSearch(makeSearch([w,linear]));expect(index.search("kiểm thử")[0].id).toBe(w.id);expect(index.search("kiem thu").map(r=>r.id)).toEqual([w.id]);expect(index.search("viet bai")[0].id).toBe(linear.id)});
 it("auto layouts all graph nodes and preserves IDs",()=>{const diagram=layout(w,complex(),null);expect(diagram.nodes.length).toBe(w.nodes.length);expect(diagram.edges.length).toBe(w.edges.length);expect(diagram.nodes.every(n=>Number.isFinite(n.position.x)&&Number.isFinite(n.position.y))).toBe(true)});
 it("saves and restores session and handles corruption",()=>{const map=new Map<string,string>();const storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,v:string)=>{map.set(key,v)}};const s=complex();expect(saveProgress(w,s,storage)).toBeNull();expect(readProgress(w,storage).session).toEqual(s);map.set("watlas:phase0:session:"+w.id,"broken");expect(readProgress(w,storage).warning).toBeTruthy()});
 it("returns warning for storage failure",()=>{expect(saveProgress(w,start(w),{setItem(){throw Error("quota")}})).toBeTruthy()});
});

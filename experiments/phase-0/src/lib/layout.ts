import dagre from "@dagrejs/dagre";
import type { Workflow,Session } from "./engine";
import { selectedPath } from "./engine";
import type { Node,Edge } from "@xyflow/react";
export function layout(w:Workflow,s:Session|null,view:string|null):{nodes:Node[];edges:Edge[]}{
 const graph=new dagre.graphlib.Graph();graph.setDefaultEdgeLabel(()=>({}));graph.setGraph({rankdir:"TB",nodesep:28,ranksep:44,marginx:16,marginy:16});
 const width=184,height=64;
 for(const n of w.nodes)graph.setNode(n.id,{width,height});
 for(const e of w.edges)graph.setEdge(e.source,e.target);
 dagre.layout(graph);
 const path=s?selectedPath(w,s.decisions):[];
 return {nodes:w.nodes.map(n=>{
  const pos=graph.node(n.id);const done=s?.completedNodeIds.includes(n.id)||(n.type==="start"&&!!s)||(n.type==="end"&&s?.status==="completed"&&s.activeNodeId===n.id);
  const active=s?.status==="in-progress"&&s.activeNodeId===n.id;const label=(done?"✓ ":"") + n.label + (active?" · Đang làm":"");
  return {id:n.id,position:{x:pos.x-width/2,y:pos.y-height/2},data:{label},style:{width,height,borderRadius:n.type==="start"||n.type==="end"?24:8,borderWidth:active||view===n.id?2:1,borderColor:active?"#2855C5":done?"#15803D":"#aab2c0",background:active?"#e5edff":done?"#e7f5ea":"#fff",color:"#181c25",fontSize:12,padding:8},draggable:false,connectable:false,ariaLabel:label};
 }),edges:w.edges.map(e=>({id:e.id,source:e.source,target:e.target,label:e.option?w.nodes.find(n=>n.id===e.source)?.options?.find(o=>o.id===e.option)?.label:undefined,style:{stroke:path.indexOf(e.target)===path.indexOf(e.source)+1&&path.includes(e.source)?"#2855C5":"#9ba3b3",strokeWidth:1.5},labelStyle:{fontSize:10},animated:false}))};
}

import {useEffect,useMemo,useState} from "react";
import {ReactFlow,Background,Controls} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {start,transition,canComplete,nodeOf,itemKey,selectedPath,type Session,type Action} from "../lib/engine";
import type {LoadedWorkflow} from "../lib/content";
import {readProgress,saveProgress} from "../lib/storage";
import {layout} from "../lib/layout";
import {Content} from "./Content";

export default function Workspace({workflow}:{workflow:LoadedWorkflow}){
 const w=workflow.definition;
 const [session,setSession]=useState<Session|null>(null);
 const [view,setView]=useState<string|null>(null);
 const [mounted,setMounted]=useState(false);
 const [warning,setWarning]=useState<string|null>(null);
 const [showDiagram,setShowDiagram]=useState(false);
 const [isMobile,setIsMobile]=useState(false);
 useEffect(()=>{
  const media=window.matchMedia("(max-width: 700px)");
  const sync=()=>setIsMobile(media.matches);sync();
  media.addEventListener("change",sync);
  return ()=>media.removeEventListener("change",sync);
 },[]);
 useEffect(()=>{
  setMounted(true);
  try{const result=readProgress(w,window.localStorage);setSession(result.session);setWarning(result.warning);setView(result.session?.activeNodeId??null)}
  catch{setWarning("Trình duyệt không cho phép lưu tiến độ.")}
 },[w]);
 const active=session?.activeNodeId??null;
 const diagramVisible=!isMobile||showDiagram;
 const viewed=nodeOf(w,view??active??w.entryNode);
 const diagram=useMemo(()=>layout(w,session,view),[w,session,view]);
 function persist(next:Session){
  setSession(next);setView(next.activeNodeId);
  try{setWarning(saveProgress(w,next,window.localStorage))}catch{setWarning("Trình duyệt không cho phép lưu tiến độ.")}
 }
 function dispatch(action:Action){
  if(!session)return;
  try{persist(transition(w,session,action))}catch(e){setWarning(e instanceof Error?e.message:"Không thể tiếp tục")}
 }
 const onActive=!!session&&viewed.id===active;
 const revisitable=!!session&&viewed.type==="decision"&&session.completedNodeIds.includes(viewed.id);
 const selected=session?selectedPath(w,session.decisions):[];
 const selectedTasks=selected.filter(id=>!["start","end"].includes(nodeOf(w,id).type));
 const knownPath=selected.length>0&&nodeOf(w,selected[selected.length-1]).type==="end";
 const finished=session?.completedNodeIds.length??0;
 return <section className="workspace" aria-label="Không gian workflow">
  <div className="workspace-top">
   <div><span className="small-label">WORKFLOW WORKSPACE</span><h2>{session?.status==="completed"?"Workflow đã hoàn thành":session?"Tiếp tục thực hiện":"Sẵn sàng bắt đầu"}</h2></div>
   <div className="workspace-actions">
    <span className="progress-text" aria-live="polite">{session?(knownPath?`${finished}/${selectedTasks.length} bước`:`${finished} bước đã xong`):"Chưa bắt đầu"}</span>
    <button className="secondary mobile-diagram" type="button" onClick={()=>setShowDiagram(x=>!x)} aria-expanded={showDiagram}>{showDiagram?"Ẩn sơ đồ":"Xem sơ đồ"}</button>
    {session&&<button type="button" className="secondary" onClick={()=>{if(confirm("Bắt đầu lại và xóa tiến độ hiện tại?"))persist(start(w))}}>Đặt lại</button>}
   </div>
  </div>
  {warning&&<div className="notice" role="status">{warning}</div>}
  <div className="workspace-grid">
   <div className={"diagram-panel "+(showDiagram?"show":"")}>
    <div className="panel-heading"><strong>Sơ đồ quy trình</strong><span>Chọn bước để xem</span></div>
    <div className="diagram-canvas">{mounted&&diagramVisible?<ReactFlow nodes={diagram.nodes} edges={diagram.edges} fitView fitViewOptions={{padding:.12}} minZoom={.2} maxZoom={2} nodesDraggable={false} nodesConnectable={false} elementsSelectable={true} onNodeClick={(_event,n)=>setView(n.id)} onNodesChange={changes=>{const selected=changes.getByType("select").find(change=>change.selected);if(selected)setView(selected.id)}} proOptions={{hideAttribution:false}}><Background gap={22} color="#d9dee6"/><Controls showInteractive={false}/></ReactFlow>:<div className="diagram-loading">Sơ đồ đang tải…</div>}</div>
    <details className="node-list" open><summary>Danh sách bước</summary>
     <ul>{w.nodes.filter(n=>n.type!=="start").map(n=><li key={n.id}><button type="button" className={viewed.id===n.id?"active":""} onClick={()=>setView(n.id)}><span>{session?.completedNodeIds.includes(n.id)||(n.id===active&&session?.status==="completed")?"✓ ":n.id===active&&session?.status==="in-progress"?"→ ":""}{n.label}</span><span aria-hidden="true">›</span></button></li>)}</ul>
    </details>
   </div>
   <div className="guide-panel">
    {!session?<div className="start-guide"><span className="small-label">MỤC TIÊU</span><h3>Bắt đầu quy trình</h3><p>{w.summary}</p><p>Chọn bước trên sơ đồ để đọc trước hoặc bắt đầu thực hiện. Tiến độ được lưu trên trình duyệt này.</p>
     {view&&viewed.type!=="start"&&<div className="preview"><span>Đang xem trước</span><h3>{viewed.label}</h3><Content blocks={workflow.content[viewed.id]??[]}/></div>}
     <button className="primary" type="button" disabled={!mounted} onClick={()=>{if(!warning||confirm("Bắt đầu phiên mới và thay thế tiến độ không tương thích?"))persist(start(w))}}>Bắt đầu workflow →</button>
    </div>:<>
     {!onActive&&<div className="preview-banner"><span>Đang xem trước — không thay đổi tiến độ.</span><button type="button" onClick={()=>setView(active)}>{session.status==="completed"?"Về kết quả":"Về bước đang làm"}</button></div>}
     {viewed.type==="end"?<div className="completion"><span className="completion-mark">✓</span><h3>{session.status==="completed"&&onActive?"Hoàn thành workflow":"Kết thúc quy trình"}</h3><p>{session.status==="completed"&&onActive?"Bạn đã hoàn thành tất cả bước bắt buộc trên nhánh đã chọn.":"Hoàn thành các bước bắt buộc trước khi kết thúc."}</p>{session.status==="completed"&&onActive&&<a href="/" className="secondary link-button">Khám phá workflow khác</a>}</div>:
     <>
      <span className="small-label">{viewed.type==="decision"?"ĐIỂM QUYẾT ĐỊNH":viewed.type==="checkpoint"?"CHECKPOINT":viewed.type==="start"?"BẮT ĐẦU":"HƯỚNG DẪN"}</span>
      <h3 className="step-title">{viewed.label}</h3>
      <Content blocks={workflow.content[viewed.id]??[]}/>
      {viewed.type==="decision"&&<div className="decision-options">{viewed.options?.map(o=><button type="button" key={o.id} className={"decision-option "+(session.decisions[viewed.id]===o.id?"selected":"")} disabled={!onActive&&!revisitable} onClick={()=>{if(session.decisions[viewed.id]&&session.decisions[viewed.id]!==o.id&&!confirm("Đổi lựa chọn sẽ xóa tiến độ phía sau điểm quyết định. Tiếp tục?"))return;dispatch({type:"choose",nodeId:viewed.id,optionId:o.id})}}><span>{o.label}</span><span>{session.decisions[viewed.id]===o.id?"✓":"→"}</span></button>)}</div>}
      {!!viewed.checklist?.length&&<fieldset className="checklist"><legend>Checklist</legend>{viewed.checklist.map(item=><label key={item.id}><input type="checkbox" disabled={!onActive} checked={session.checklist[itemKey(viewed.id,item.id)]===true} onChange={e=>dispatch({type:"toggle",nodeId:viewed.id,itemId:item.id,checked:e.target.checked})}/><span>{item.label}{item.required&&<small> · Bắt buộc</small>}</span></label>)}</fieldset>}
      {viewed.type==="checkpoint"&&<fieldset className="checklist"><legend>Xác nhận kết quả</legend><label><input type="checkbox" disabled={!onActive} checked={session.checkpoints[viewed.id]===true} onChange={e=>dispatch({type:"confirm",nodeId:viewed.id,checked:e.target.checked})}/>Đã kiểm tra kết quả theo hướng dẫn</label></fieldset>}
      {onActive&&["action","checkpoint"].includes(viewed.type)&&<div className="step-footer"><button type="button" className="primary" disabled={!canComplete(w,session,viewed.id)} onClick={()=>dispatch({type:"complete",nodeId:viewed.id})}>Hoàn thành bước này →</button></div>}
     </>}
    </>}
   </div>
  </div>
 </section>
}

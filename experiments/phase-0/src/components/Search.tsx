import {useEffect,useMemo,useState} from "react";
import {domainLabel} from "../lib/domain";
import {readSearch} from "../lib/search";
import type {Workflow} from "../lib/engine";
export default function Search({serialized,workflows}:{serialized:string;workflows:Workflow[]}){
 const [query,setQuery]=useState("");
 const [ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 const index=useMemo(()=>readSearch(serialized),[serialized]);
 const matches=query.trim()?index.search(query).map(r=>workflows.find(w=>w.id===r.id)).filter((w):w is Workflow=>!!w):workflows;
 return <section aria-label="Thư viện mẫu"><label className="search-field"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" disabled={!ready} aria-label="Tìm workflow" placeholder="Bạn muốn thực hiện công việc gì?" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <p className="search-count" aria-live="polite">{matches.length} workflow thử nghiệm</p><div className="workflow-list">{matches.map(w=><a className="workflow-card" key={w.id} href={"/vi/workflows/"+w.id+"/"}><span className="small-label">{domainLabel(w.domain)}</span><h2>{w.title}</h2><p>{w.summary}</p><span className="card-bottom"><span>{w.estimatedMinutes} phút · {w.nodes.length-2} node hướng dẫn</span><span aria-hidden="true">→</span></span></a>)}</div>
 {!matches.length&&<p className="notice">Không tìm thấy kết quả. Hãy thử từ khóa khác.</p>}</section>
}

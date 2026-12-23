import {restore,type Workflow,type Session} from "./engine";
const key=(id:string)=>"watlas:phase0:session:"+id;
export function readProgress(w:Workflow,store:Pick<Storage,"getItem">):{session:Session|null;warning:string|null}{
 try{const raw=store.getItem(key(w.id));if(!raw)return {session:null,warning:null};return {session:restore(w,JSON.parse(raw)),warning:null}}
 catch{return {session:null,warning:"Không thể khôi phục tiến độ đã lưu. Bạn có thể bắt đầu phiên mới."}}
}
export function saveProgress(w:Workflow,s:Session,store:Pick<Storage,"setItem">):string|null{
 try{store.setItem(key(w.id),JSON.stringify(s));return null}catch{return "Trình duyệt không lưu được tiến độ. Phiên hiện tại vẫn hoạt động."}
}

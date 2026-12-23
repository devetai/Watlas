import MiniSearch from "minisearch";
import type { Workflow } from "./engine";
export const normalize=(term:string)=>term.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d");
export type SearchDoc={id:string;title:string;summary:string;aliases:string;domain:string};
const options={fields:["title","summary","aliases","domain"],storeFields:["title","summary","domain"],processTerm:normalize,searchOptions:{boost:{title:5,aliases:3},prefix:true,fuzzy:0.15,combineWith:"AND" as const}};
export function makeSearch(definitions:Workflow[]){const index=new MiniSearch<SearchDoc>(options);index.addAll(definitions.map(w=>({id:w.id,title:w.title,summary:w.summary,aliases:w.aliases.join(" "),domain:w.domain})));return JSON.stringify(index)}
export function readSearch(serialized:string){return MiniSearch.loadJSON<SearchDoc>(serialized,options)}

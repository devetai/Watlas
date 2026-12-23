import { readdirSync,readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Workflow } from "./engine";
import { validateWorkflow } from "./validation";
import { parseRestricted,type Block } from "./restricted-content";
export type LoadedWorkflow={definition:Workflow;content:Record<string,Block[]>};
const fixtureRoot=resolve(process.cwd(),"fixtures");
export function loadFixtures():LoadedWorkflow[]{
 return readdirSync(fixtureRoot,{withFileTypes:true}).filter(d=>d.isDirectory()&&!d.name.startsWith("_")).sort((a,b)=>a.name.localeCompare(b.name)).map(dir=>{
  const path=resolve(fixtureRoot,dir.name);const definition=validateWorkflow(JSON.parse(readFileSync(resolve(path,"workflow.json"),"utf8")));
  if(definition.id!==dir.name)throw new Error("Fixture directory must match workflow ID");
  const content:Record<string,Block[]>={};
  for(const node of definition.nodes)if(node.contentFile)content[node.id]=parseRestricted(readFileSync(resolve(path,"vi",node.contentFile),"utf8"));
  return {definition,content};
 });
}

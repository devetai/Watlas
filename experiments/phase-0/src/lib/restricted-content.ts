import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";
export type Block={type:string;value?:string;depth?:number;ordered?:boolean;lang?:string;url?:string;name?:string;title?:string;children?:Block[]};
type AST={type:string;value?:string;depth?:number;ordered?:boolean;lang?:string;url?:string;name?:string|null;attributes?:{type:string;name?:string;value?:unknown}[];children?:AST[]};
const allowed=new Set(["root","heading","paragraph","text","strong","emphasis","inlineCode","code","list","listItem","break","thematicBreak","link"]);
const components=new Set(["Tip","Warning","ExpectedOutput","PromptBlock"]);
function safeUrl(url:string){if(/^[\u0000-\u0020]/.test(url))throw new Error("Unsafe link whitespace");if(!/^https?:\/\//i.test(url)&&!/^\/(?!\/)/.test(url)&&!/^#/.test(url))throw new Error("Unsafe link protocol");if(/[\u0000-\u001f\\]/.test(url))throw new Error("Unsafe link");return url}
export function parseRestricted(source:string):Block[]{
 if(source.length>50000)throw new Error("Content exceeds fixture size limit");
 const tree=unified().use(remarkParse).use(remarkMdx).parse(source) as unknown as AST;
 function walk(n:AST,depth=0):Block{
  if(depth>40)throw new Error("Content nesting limit");
  if(n.type==="mdxJsxFlowElement"){
   if(!n.name||!components.has(n.name))throw new Error("Component not allowed: "+n.name);
   const attrs=n.attributes??[];
   if(attrs.length>1||attrs.some(a=>a.type!=="mdxJsxAttribute"||a.name!=="title"||typeof a.value!=="string"))throw new Error("Only literal title attribute is allowed");
   return {type:"component",name:n.name,title:attrs[0]?.value as string|undefined,children:(n.children??[]).map(c=>walk(c,depth+1))};
  }
  if(!allowed.has(n.type))throw new Error("Syntax not allowed: "+n.type);
  const block:Block={type:n.type};
  if(typeof n.value==="string")block.value=n.value;
  if(n.depth)block.depth=n.depth;if(n.ordered)block.ordered=true;if(n.lang)block.lang=n.lang;
  if(n.type==="link")block.url=safeUrl(n.url??"");
  if(n.children)block.children=n.children.map(c=>walk(c,depth+1));
  return block;
 }
 return walk(tree).children??[];
}

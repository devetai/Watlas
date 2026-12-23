import {useState,type ReactNode} from "react";
import type {Block} from "../lib/restricted-content";
function CopyCode({value,lang}:{value:string;lang?:string}){
 const [copied,setCopied]=useState(false);
 const [copyError,setCopyError]=useState(false);
 return <div className="code-block"><div className="code-bar"><span>{lang||"Code"}</span><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setCopyError(false);setCopied(true);setTimeout(()=>setCopied(false),1600)}catch{setCopied(false);setCopyError(true)}}}>{copied?"Đã sao chép":"Sao chép"}</button></div>{copyError&&<p role="status">Không thể sao chép tự động. Hãy chọn và sao chép đoạn mã.</p>}<pre><code>{value}</code></pre></div>
}
const names:Record<string,string>={Tip:"Gợi ý",Warning:"Lưu ý",ExpectedOutput:"Kết quả kỳ vọng",PromptBlock:"Prompt"};
function render(b:Block,index:number):ReactNode{
 const key=index;const children=b.children?.map(render);
 switch(b.type){
  case "text":return b.value;
  case "heading":return b.depth===1?<h2 key={key}>{children}</h2>:b.depth===2?<h3 key={key}>{children}</h3>:<h4 key={key}>{children}</h4>;
  case "paragraph":return <p key={key}>{children}</p>;
  case "strong":return <strong key={key}>{children}</strong>;
  case "emphasis":return <em key={key}>{children}</em>;
  case "inlineCode":return <code key={key}>{b.value}</code>;
  case "code":return <CopyCode key={key} value={b.value??""} lang={b.lang}/>;
  case "list":return b.ordered?<ol key={key}>{children}</ol>:<ul key={key}>{children}</ul>;
  case "listItem":return <li key={key}>{children}</li>;
  case "break":return <br key={key}/>;
  case "thematicBreak":return <hr key={key}/>;
  case "link":return <a key={key} href={b.url}>{children}</a>;
  case "component":return <aside key={key} className={"callout "+(b.name??"").toLowerCase()}><strong>{b.title||names[b.name??""]}</strong>{children}</aside>;
  default:return null;
 }
}
export function Content({blocks}:{blocks:Block[]}){return <div className="content">{blocks.map(render)}</div>}

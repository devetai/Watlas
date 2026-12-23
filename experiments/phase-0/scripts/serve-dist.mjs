import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve("dist");
const contentTypes={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".json":"application/json",".woff2":"font/woff2"};
createServer(async(req,res)=>{
 try {
  let path=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname));
  if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return}
  if((await stat(path)).isDirectory())path=resolve(path,"index.html");
  const bytes=await readFile(path);
  res.writeHead(200,{"Content-Type":contentTypes[extname(path)]||"application/octet-stream"}).end(bytes);
 }catch{res.writeHead(404).end("Not found")}
}).listen(4321,"127.0.0.1",()=>console.log("Serving static dist at http://127.0.0.1:4321"));

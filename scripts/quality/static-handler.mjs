import { lstat, readFile, realpath, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { staticHeaders } from "./static-headers.mjs";

const contentTypes = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8"
};

// Used by the loopback browser preview and the private HTTPS rehearsal.
// Only serve the trusted built directory, never a source checkout.
export async function createStaticHandler(root, extraHeaders = {}) {
  if (!(await lstat(root)).isDirectory()) throw new Error("Static root must be a real directory");
  const canonicalRoot = await realpath(root);
  const contained = (path) => path === canonicalRoot || path.startsWith(canonicalRoot + sep);
  function send(req, res, status, bytes, ext) {
    res.writeHead(status, { ...staticHeaders(ext === ".html" ? bytes.toString("utf8") : undefined),
      ...extraHeaders, "Content-Type": contentTypes[ext] || "application/octet-stream" });
    res.end(req.method === "HEAD" ? undefined : bytes);
  }
  return async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...staticHeaders(), ...extraHeaders, Allow: "GET, HEAD" }).end();
      return;
    }
    try {
      const candidate = resolve(canonicalRoot, `.${decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname)}`);
      if (!contained(candidate)) throw new Error("Outside static root");
      let path = await realpath(candidate);
      if (!contained(path)) throw new Error("Outside static root");
      if ((await stat(path)).isDirectory()) path = await realpath(resolve(path, "index.html"));
      if (!contained(path) || !(await stat(path)).isFile()) throw new Error("Not a static file");
      send(req, res, 200, await readFile(path), extname(path));
    } catch {
      // Serve only the built error page, never details of local file paths.
      try {
        const path = await realpath(resolve(canonicalRoot, "404.html"));
        if (!contained(path) || !(await stat(path)).isFile()) throw new Error("Invalid error page");
        send(req, res, 404, await readFile(path), ".html");
      } catch {
        send(req, res, 404, Buffer.from("Not found"), ".txt");
      }
    }
  };
}

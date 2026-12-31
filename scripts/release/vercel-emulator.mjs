// Loopback stand-in for the hosting provider: serves the generated Build Output
// (config.json routes and static files) and can switch between complete releases,
// like a production alias. For rehearsals only; it never leaves 127.0.0.1.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8", ".xml": "application/xml", ".png": "image/png", ".txt": "text/plain; charset=utf-8"
};

async function loadRelease(output) {
  const config = JSON.parse(await readFile(join(output, "config.json"), "utf8"));
  if (config.version !== 3 || !Array.isArray(config.routes)) throw new Error("Expected Build Output API v3");
  return { output, routes: config.routes.map(route => ({ ...route, pattern: new RegExp(route.src) })) };
}

export async function startEmulator() {
  let active;
  const server = createServer(async (request, response) => {
    const release = active; // One request is answered by one release, even during a switch.
    try {
      const { pathname } = new URL(request.url, "http://127.0.0.1");
      const route = release?.routes.find(rule => rule.pattern.test(pathname) && (!rule.methods || rule.methods.includes(request.method)));
      if (!route) { response.writeHead(503).end(); return; }
      if (!route.dest) { response.writeHead(route.status, route.headers).end(); return; }
      const body = await readFile(join(release.output, "static", route.dest)).catch(error => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (!body) { response.writeHead(404, { "Content-Type": "text/plain" }).end("NOT_FOUND"); return; }
      response.writeHead(route.status ?? 200, { ...route.headers, "Content-Type": mime[extname(route.dest)] ?? "application/octet-stream" });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch { response.writeHead(500).end(); }
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    /** Point "production" at another complete release. */
    activate: async output => { active = await loadRelease(output); },
    close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); })
  };
}

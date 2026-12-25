import { createServer } from "node:http";
import { resolve } from "node:path";
import { createStaticHandler } from "./static-handler.mjs";

const port = Number(process.env.WATLAS_PREVIEW_PORT ?? 4321);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid loopback preview port");
const handler = await createStaticHandler(resolve("dist"));
createServer(handler).listen(port, "127.0.0.1", () => console.log(`Serving static dist at http://127.0.0.1:${port}`));

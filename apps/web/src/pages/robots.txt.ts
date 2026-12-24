import { createRobots, readReleaseSettings } from "../release-site";

export const prerender = true;
export function GET() {
  return new Response(createRobots(readReleaseSettings(process.env)), {
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

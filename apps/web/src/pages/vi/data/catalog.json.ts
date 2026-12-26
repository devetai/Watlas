import { jsonResponse, staticData } from "../../../lib/static-data";

export const prerender = true;
export const GET = () => jsonResponse(staticData().catalog);

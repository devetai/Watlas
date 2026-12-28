import type { APIContext } from "astro";
import { publishedLocales } from "../../../catalog";
import type { Locale } from "../../../i18n/locale";
import { jsonResponse, staticData } from "../../../lib/static-data";

export const prerender = true;
export const getStaticPaths = () => publishedLocales().map(locale => ({ params: { locale }, props: { locale } }));
export const GET = ({ props }: APIContext<{ locale: Locale }>) => jsonResponse(staticData(props.locale).catalog);

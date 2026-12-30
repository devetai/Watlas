import { renderToString } from "react-dom/server";
import { Showcase } from "./app";

/** For build.mjs: the page as a server would send it, with the first choice of every switch. */
export const render = () => renderToString(<Showcase />);

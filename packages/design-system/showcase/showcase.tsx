import { createRoot, hydrateRoot } from "react-dom/client";
import "../src/tokens/tokens.css";
import "../src/foundations/base.css";
import "../src/foundations/play.css";
import "../src/foundations/layout.css";
import "../src/foundations/section-head.css";
import "../src/patterns/collection.css";
import "../src/patterns/desk.css";
import "../src/patterns/detail.css";
import "../src/patterns/discovery.css";
import "../src/patterns/editorial.css";
import "../src/patterns/reading.css";
import "../src/patterns/workspace.css";
import { Showcase } from "./app";
import "./showcase.css";

const root = document.getElementById("root");
if (root?.hasAttribute("data-static")) {
  // The browser tests read what React had to correct.
  const wrong: string[] = [];
  Object.assign(window, { hydrationErrors: wrong });
  hydrateRoot(root, <Showcase />, { onRecoverableError: error => wrong.push(String(error)) });
} else if (root) createRoot(root).render(<Showcase />);

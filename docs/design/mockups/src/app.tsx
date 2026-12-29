import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css"; import "./styles/base.css"; import "./styles/ui.css"; import "./styles/route.css"; import "./styles/shell.css";
import "./styles/home.css"; import "./styles/explore.css"; import "./styles/sets.css"; import "./styles/collections.css"; import "./styles/guides.css"; import "./styles/workflow.css"; import "./styles/workspace.css"; import "./styles/my.css"; import "./styles/about.css"; import "./styles/search.css"; import "./styles/board.css";
import Home from "./pages/home"; import Explore from "./pages/explore"; import Collections from "./pages/collections"; import Guides from "./pages/guides"; import WorkflowDetail from "./pages/workflow"; import Workspace from "./pages/workspace"; import MyWorkflows from "./pages/my"; import About from "./pages/about"; import Search from "./pages/search"; import Board from "./pages/board";
import { usePageStart, usePlace } from "./router";
import { Shell } from "./shell";
/** explore[/domain] · collections[/id] · guides[/id] · workflows/id (detail) · workflows/id/work (workspace) · my-workflows · about · board */
function Page() {
  const { parts: [section, id, sub], locale } = usePlace(); usePageStart(`${locale}/${section}/${id}/${sub}`);
  switch (section) {
    case undefined: return <Home />; case "explore": return <Explore key={id} />; case "collections": return <Collections />; case "guides": return <Guides />; case "my-workflows": return <MyWorkflows />; case "board": return <Board />; case "about": return <About />;
    case "workflows": return sub === "work" ? <Workspace key={id} /> : <WorkflowDetail key={id} />;
    default: return <About />;
  }
}
createRoot(document.getElementById("root")!).render(<StrictMode><Shell><Page /></Shell><Search /></StrictMode>);

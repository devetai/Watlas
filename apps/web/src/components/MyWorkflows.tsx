import { Loading } from "@watlas/design-system/primitives/loading";
import { type ComponentProps, type ComponentType, useEffect, useState } from "react";
import { type Locale, localePath } from "../i18n/locale";
import type { DashboardWorkflow } from "../lib/bookmarks";
import type Desk from "./desk/Desk";
import "@watlas/design-system/patterns/desk.css";

type Props = { locale: Locale; text: { title: string; explore: string; reading: string }; workflows: DashboardWorkflow[] };

/** Asked for at once, beside the scripts of the frame: the page needs it, but not to show its title and a way to the library. */
const desk = typeof window === "undefined" ? undefined : import("./desk/Desk");
desk?.catch(() => {});

export default function MyWorkflows({ locale, text, workflows }: Props) {
  const [Loaded, setLoaded] = useState<ComponentType<ComponentProps<typeof Desk>>>();
  useEffect(() => {
    let active = true;
    desk?.then(module => { if (active) setLoaded(() => module.default); }, () => {
      // The frame has a message for scripts that do not come. What is stored stays as it is.
      const message = document.getElementById("load-error");
      if (message) message.hidden = false;
    });
    return () => { active = false; };
  }, []);
  const reading = (
    <div className="wrap desk-top">
      <header className="desk-head"><h1>{text.title}</h1><nav><a href={localePath(locale, "explore/")}>{text.explore}</a></nav></header>
      <div className="desk-reading"><Loading lines={4}>{text.reading}</Loading></div>
    </div>
  );
  return Loaded ? <Loaded locale={locale} title={text.title} workflows={workflows} reading={reading} /> : reading;
}

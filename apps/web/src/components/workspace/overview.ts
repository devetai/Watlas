export type WorkflowLink = { href: string; title: string };
export type Overview = { outputs: readonly string[]; next?: WorkflowLink | undefined; related: readonly WorkflowLink[] };

/** What the overview says already. The island reads it there, so the page does not carry it twice. */
export function readOverview(): Overview {
  const links = (selector: string) => [...document.querySelectorAll<HTMLAnchorElement>(`#workflow-overview ${selector}`)]
    .map(link => ({ href: link.getAttribute("href") ?? "", title: link.textContent }));
  const [next] = links("a[data-next]");
  return {
    outputs: [...document.querySelectorAll("#workflow-outputs + ul > li")].map(item => item.textContent),
    next,
    related: links(".related h3 a").filter(({ href }) => href !== next?.href).slice(0, 3),
  };
}

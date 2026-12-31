import { Related } from "@watlas/design-system/components/related";
import { WorkflowEntry } from "@watlas/design-system/components/workflow-entry";
import { ButtonLink } from "@watlas/design-system/primitives/button";
import { VisuallyHidden } from "@watlas/design-system/primitives/visually-hidden";
import { type Locale, localePath } from "../../i18n/locale";
import { workspaceTexts } from "../../i18n/workspace";
import type { WorkflowLink } from "./overview";

/** After the last step: the following workflow of the learning path. */
export function NextOnPath({ locale, link }: { locale: Locale; link: WorkflowLink }) {
  const text = workspaceTexts[locale];
  return (
    <>
      <Related title={text.nextTitle}>{[<WorkflowEntry key={link.href} {...link} />]}</Related>
      <ButtonLink href={link.href} iconEnd="next">{text.open}<VisuallyHidden>: {link.title}</VisuallyHidden></ButtonLink>
    </>
  );
}

/** Other ways to go on. Titles alone, without facts beside them, look like links. */
export function More({ locale, related }: { locale: Locale; related: readonly WorkflowLink[] }) {
  const text = workspaceTexts[locale];
  return (
    <>
      {related.length > 0 && <Related title={text.related}>{related.map(({ href, title }) => <a key={href} href={href}>{title}</a>)}</Related>}
      <div>
        <p><ButtonLink look="text" href={localePath(locale, "my-workflows/")}>{text.saved}</ButtonLink></p>
        <p><ButtonLink look="text" href={localePath(locale, "explore/")}>{text.explore}</ButtonLink></p>
      </div>
    </>
  );
}

import type { Collection, Guide } from "@watlas/search";
import { Chain } from "@watlas/design-system/cartography/chain";
import { SignLegend } from "@watlas/design-system/cartography/sign-legend";
import { PathBrief } from "@watlas/design-system/components/path-brief";
import { Icon } from "@watlas/design-system/primitives/icon";
import { readDiscovery } from "../../catalog-discovery";
import { editorialTexts } from "../../i18n/editorial";
import { type Locale, localePath } from "../../i18n/locale";
import { pageTexts } from "../../i18n/pages";
import { pathName } from "../collections/links";
import { CollectionFacts, definitionOf, routeOf } from "../home/library";

// Parts of the guide pages. Plain HTML, no script.

/** A short workflow with one step of each kind. */
const SAMPLE = "debug-reproduction";

export function SignSample({ locale }: { locale: Locale }) {
  const text = editorialTexts[locale].guide;
  const definition = definitionOf(SAMPLE);
  const title = readDiscovery(locale).workflows.find(({ id }) => id === SAMPLE)?.title;
  // A language without that workflow does not name it.
  return title && <SignLegend graph={definition} field={definition.domain} names={text.signs} caption={text.sample(title)} />;
}

/** The learning paths that a guide leads to, as pictures only: the guide itself names them. */
export function PathPictures({ paths }: { paths: readonly Collection[] }) {
  return <div className="guides-chains">{paths.map(path => <Chain key={path.id} routes={path.workflowIds.map(routeOf)} step={6} />)}</div>;
}

/** Paths that a section names, each with its route: a list of links would not say what they are. */
export function Paths({ locale, paths }: { locale: Locale; paths: readonly Collection[] }) {
  return <ul className="guides-paths">{paths.map(path => (
    <PathBrief
      key={path.id}
      title={pathName(locale, path)}
      href={localePath(locale, `collections/${path.id}/`)}
      chain={<Chain routes={path.workflowIds.map(routeOf)} />}
      facts={<CollectionFacts locale={locale} collection={path} />}
    />
  ))}</ul>;
}

/** The guides before and after this one, only those that exist. */
export function Turn({ locale, previous, next }: { locale: Locale; previous?: Guide; next?: Guide }) {
  const text = editorialTexts[locale].guide;
  if (!previous && !next) return null;
  return (
    <nav className="guides-turn" aria-label={text.other}>
      {previous && <a rel="prev" href={localePath(locale, `guides/${previous.id}/`)}><small><Icon name="back" />{text.previous}</small>{previous.title}</a>}
      {next && <a rel="next" href={localePath(locale, `guides/${next.id}/`)}><small>{text.next}<Icon name="next" /></small>{next.title}</a>}
    </nav>
  );
}

export function More({ locale }: { locale: Locale }) {
  const text = pageTexts[locale].guides;
  const links = [["explore/", text.explore], ["collections/", text.collections], ["my-workflows/", text.saved]] as const;
  return (
    <nav aria-label={text.more}>
      <h2>{text.more}</h2>
      <ul>{links.map(([path, name]) => <li key={path}><a href={localePath(locale, path)}>{name}</a></li>)}</ul>
    </nav>
  );
}

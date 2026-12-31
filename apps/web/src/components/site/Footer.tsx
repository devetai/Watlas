import { SiteFooter, type SiteFooterProps } from "@watlas/design-system/components/site-footer";

export type FooterProps = Omit<SiteFooterProps, "legal"> & { rights: string; terms: { href: string; label: string } };

/** Static: it needs no script. */
export default function Footer({ rights, terms, ...rest }: FooterProps) {
  return <SiteFooter {...rest} legal={<>{`${rights}. `}<a href={terms.href}>{terms.label}</a></>} />;
}

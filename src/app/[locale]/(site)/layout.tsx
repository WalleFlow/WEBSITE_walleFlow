interface SiteLayoutProps {
  children: React.ReactNode;
}

/** Stage A: bare main landmark. Nav, skip link and footer arrive in stage B. */
export default function SiteLayout({ children }: SiteLayoutProps) {
  return <main id="main">{children}</main>;
}

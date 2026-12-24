import { type ReactNode, type MouseEvent, useEffect, useState } from 'react';

const getHash = () => {
  const h = window.location.hash.slice(1);
  return h.startsWith('/') ? h : `/${h}`;
};

export function navigate(to: string) {
  window.location.hash = to;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function useRouterPath(): string {
  const [path, setPath] = useState(getHash);
  useEffect(() => {
    const onChange = () => setPath(getHash());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return path;
}

interface LinkProps {
  to: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
}

export function Link({ to, className, children, onClick, ariaLabel }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick();
    if (window.location.hash === `#${to}`) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  return (
    <a href={`#${to}`} className={className} onClick={handle} aria-label={ariaLabel}>
      {children}
    </a>
  );
}

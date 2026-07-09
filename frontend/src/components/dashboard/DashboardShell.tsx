'use client';

import {
  AdjustmentsHorizontalIcon,
  ArrowTrendingUpIcon,
  Bars3Icon,
  BellIcon,
  BuildingOffice2Icon,
  ChartBarSquareIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentCheckIcon,
  HomeIcon,
  MapPinIcon,
  MegaphoneIcon,
  ArrowRightStartOnRectangleIcon,
  UserGroupIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from '@/components/common/Logo';
import { useAuthStore } from '@/store/authStore';

const navigation = [
  { name: 'Overview', href: '/dashboard/overview', icon: HomeIcon },
  { name: 'Constituencies', href: '/dashboard/districts', icon: MapPinIcon },
  { name: 'Candidates', href: '/dashboard/candidates', icon: UserGroupIcon },
  { name: 'Surveys', href: '/dashboard/surveys', icon: ClipboardDocumentCheckIcon },
  { name: 'Campaigns', href: '/dashboard/campaigns', icon: MegaphoneIcon },
  { name: 'Predictions', href: '/dashboard/reports', icon: ArrowTrendingUpIcon },
  { name: 'News pulse', href: '/dashboard/villages', icon: BuildingOffice2Icon },
  { name: 'AI Copilot', href: '/dashboard/chat', icon: ChatBubbleLeftRightIcon },
];

export function DashboardShell({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const clearSession = useAuthStore((state) => state.clearSession);
  const initials = user?.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'VM';
  const constituency = user?.candidateProfile?.constituency ?? 'Campaign workspace';
  const districtCity = user?.candidateProfile?.districtCity;
  const state = user?.candidateProfile?.state ?? 'India';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReady(true);
      if (!accessToken) router.replace('/auth/login');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [accessToken, router]);

  const logout = () => {
    clearSession();
    router.replace('/');
  };

  if (!ready || !accessToken) {
    return <main className="session-loading"><Logo /><p>Opening your secure workspace…</p></main>;
  }

  return (
    <div className="dashboard-frame">
      {mobileOpen && <button type="button" aria-label="Close navigation" className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo"><Logo /></div>
        <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><XMarkIcon /></button>
        <nav className="sidebar-nav">
          <p>Workspace</p>
          {navigation.map(({ name, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} className={active ? 'active' : ''} onClick={() => setMobileOpen(false)}>
                <Icon />
                <span>{name}</span>
                {name === 'AI Copilot' && <i>AI</i>}
              </Link>
            );
          })}
          <p className="sidebar-section">Manage</p>
          <Link href="/dashboard/settings" className={pathname === '/dashboard/settings' ? 'active' : ''}>
            <AdjustmentsHorizontalIcon /><span>Settings</span>
          </Link>
        </nav>
        <div className="sidebar-usage">
          <div><ChartBarSquareIcon /><span>Monthly intelligence</span></div>
          <strong>68% used</strong>
          <span className="usage-track"><i /></span>
          <small>3,240 credits remaining</small>
        </div>
        <button type="button" className="sidebar-user sidebar-user-button" onClick={() => setAccountOpen((open) => !open)}>
          <span className="avatar">{initials}</span>
          <div><strong>{user?.name}</strong><small>{user?.candidateProfile?.party ?? 'Candidate plan'}</small></div>
          <span className="status-dot" />
        </button>
        {accountOpen && (
          <div className="account-menu">
            <div><strong>{user?.email}</strong><small>{user?.identityVerification?.mobileVerified ? 'Mobile verified' : 'Account active'}</small></div>
            <Link href="/dashboard/settings" onClick={() => setAccountOpen(false)}>Profile & settings</Link>
            <button type="button" onClick={logout}><ArrowRightStartOnRectangleIcon /> Sign out</button>
          </div>
        )}
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div>
            <button type="button" className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Bars3Icon /></button>
            <p>{state} election intelligence</p>
            <strong>{constituency}{districtCity ? ` · ${districtCity}` : ''}</strong>
          </div>
          <div className="topbar-actions">
            <Link href="/dashboard/candidates" className="topbar-search" aria-label="Search VoteMind">
              <span>⌕</span><i>Search intelligence</i><kbd>⌘ K</kbd>
            </Link>
            <Link href="/dashboard/campaigns" aria-label="View notifications" className="icon-button">
              <BellIcon /><i />
            </Link>
            <Link href="/dashboard/chat" className="button button-primary">Ask VoteMind</Link>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {navigation.slice(0, 4).map(({ name, href, icon: Icon }) => (
            <Link key={href} href={href} className={pathname.startsWith(href) ? 'active' : ''}><Icon /><span>{name}</span></Link>
          ))}
          <button type="button" onClick={() => setMobileOpen(true)}><Bars3Icon /><span>More</span></button>
        </nav>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { PlcProvider, usePlc } from './context/PlcContext';
import { AboutPage } from './pages/AboutPage';
import { BlogsPage } from './pages/BlogsPage';
import { ContactPage } from './pages/ContactPage';
import { ExecutiveMembersPage } from './pages/ExecutiveMembersPage';
import { HomePage } from './pages/HomePage';
import { PortalDashboard } from './pages/portal/PortalDashboard';
import { PortalLoginPage } from './pages/portal/PortalLoginPage';
import { ServicesPage } from './pages/ServicesPage';

const RouterView: React.FC = () => {
  const { route, session, navigate } = usePlc();

  useEffect(() => {
    const meta = document.querySelector('meta[name="robots"]');
    if (route.startsWith('/plc-portal')) {
      if (!meta) {
        const m = document.createElement('meta');
        m.name = 'robots';
        m.content = 'noindex, nofollow';
        document.head.appendChild(m);
      } else {
        meta.setAttribute('content', 'noindex, nofollow');
      }
    } else if (meta) {
      meta.remove();
    }
  }, [route]);

  const normalizedRoute = route.length > 1 ? route.replace(/\/+$/, '') : route;

  useEffect(() => {
    if (normalizedRoute === '/plc-portal' && !session) {
      navigate('/plc-portal/login');
    } else if (
      (normalizedRoute === '/plc-portal/dashboard' || normalizedRoute === '/plc-portal/ai-drafting') &&
      !session
    ) {
      navigate('/plc-portal/login');
    }
  }, [navigate, normalizedRoute, session]);

  if (normalizedRoute === '/plc-portal/login') return <PortalLoginPage />;
  if (normalizedRoute === '/plc-portal/ai-drafting') {
    return session ? <PortalDashboard initialTab="ai-drafting" /> : <PortalLoginPage />;
  }
  if (normalizedRoute === '/plc-portal/dashboard' || normalizedRoute === '/plc-portal') {
    return session ? <PortalDashboard initialTab="overview" /> : <PortalLoginPage />;
  }

  if (normalizedRoute === '/about') return <AboutPage />;
  if (normalizedRoute === '/services') return <ServicesPage />;
  if (normalizedRoute === '/executive-members') return <ExecutiveMembersPage />;
  if (normalizedRoute === '/blogs') return <BlogsPage />;
  if (normalizedRoute === '/contact') return <ContactPage />;

  return <HomePage />;
};

export default function App() {
  return (
    <PlcProvider>
      <RouterView />
    </PlcProvider>
  );
}

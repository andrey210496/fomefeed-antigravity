import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import RouteGuard from '@/components/common/RouteGuard';

// Lazy load pages for code splitting
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const FeedPage = lazy(() => import('@/pages/feed/FeedPage'));
const PartnerDashboard = lazy(() => import('@/pages/partner/PartnerDashboard'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));

function LoadingScreen() {
  return (
    <div className="h-screen bg-dark-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-white/20 text-sm">Carregando...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackHandler />} />

            {/* Customer routes */}
            <Route
              path="/feed"
              element={
                <RouteGuard allowedRoles={['customer']}>
                  <FeedPage />
                </RouteGuard>
              }
            />

            {/* Partner routes */}
            <Route
              path="/partner/*"
              element={
                <RouteGuard allowedRoles={['partner']}>
                  <PartnerDashboard />
                </RouteGuard>
              }
            />

            {/* Admin routes */}
            <Route
              path="/admin/*"
              element={
                <RouteGuard allowedRoles={['admin', 'collaborator']}>
                  <AdminDashboard />
                </RouteGuard>
              }
            />

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

// Auth callback handler for OAuth
function AuthCallbackHandler() {
  return (
    <div className="h-screen bg-dark-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-white/20 text-sm">Autenticando...</p>
      </div>
    </div>
  );
}

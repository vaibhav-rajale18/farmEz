import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './components/routing/ProtectedRoute.jsx';
import { RoleRoute } from './components/routing/RoleRoute.jsx';
import { ErrorBoundary } from './components/ui/index.js';
import { AdminPage } from './pages/AdminPage.jsx';
import { AssistantPage } from './pages/AssistantPage.jsx';
import { CheckoutPage } from './pages/CheckoutPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ExchangePage } from './pages/ExchangePage.jsx';
import { FinancesPage } from './pages/FinancesPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MandiPage } from './pages/MandiPage.jsx';
import { MarketplacePage } from './pages/MarketplacePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { OffersPage } from './pages/OffersPage.jsx';
import { OrderDetailPage } from './pages/OrderDetailPage.jsx';
import { OrdersPage } from './pages/OrdersPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SellPage } from './pages/SellPage.jsx';
import { UnauthorizedPage } from './pages/UnauthorizedPage.jsx';
import { useAuthStore } from './store/authStore.js';

export default function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              {/* Agri-Inputs Store */}
              <Route path="/market" element={<Navigate to="/marketplace" replace />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/marketplace/:slug" element={<ProductDetailPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />

              {/* Direct Harvest Exchange */}
              <Route path="/exchange" element={<ExchangePage />} />
              <Route path="/offers" element={<OffersPage />} />

              {/* AI Krishi Assistant */}
              <Route path="/assistant" element={<AssistantPage />} />

              {/* Analytics & Finance */}
              <Route path="/mandi" element={<MandiPage />} />
              <Route path="/finances" element={<FinancesPage />} />

              <Route element={<RoleRoute allowedRoles={['farmer', 'admin']} />}>
                <Route path="/sell" element={<SellPage />} />
              </Route>

              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              <Route element={<RoleRoute allowedRoles={['admin']} />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

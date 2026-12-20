import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CartProvider } from './context/CartContext';
import { CatalogProvider } from './context/CatalogContext';
import Navbar from './components/Navbar';
import CategorySubNav from './components/CategorySubNav';
import Footer from './components/Footer';
import FloatingContact from './components/FloatingContact';
import MobileCartBar from './components/MobileCartBar';
import CartDrawer from './components/CartDrawer';
import FlyToCartOverlay from './components/FlyToCartOverlay';
import HomePage from './pages/HomePage';

// Lazy-loaded routes so the initial Homepage bundle stays tiny & ultra-fast
const MenuPage = lazy(() => import('./pages/MenuPage'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const MealPage = lazy(() => import('./pages/MealPage'));
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const ModelPreviewPage = lazy(() => import('./pages/ModelPreviewPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-3 border-[#129442]/25 border-t-[#129442] animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <CatalogProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <CartProvider>
              <BrowserRouter>
                <div className="min-h-screen flex flex-col">
                  <Navbar />
                  <div className="pt-16 sm:pt-18">
                    <CategorySubNav />
                  </div>
                  <div className="flex-1">
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/menu" element={<MenuPage />} />
                        <Route path="/category/:slug" element={<CategoryPage />} />
                        <Route path="/meal/:slug" element={<MealPage />} />
                        <Route path="/subscriptions" element={<SubscriptionsPage />} />
                        <Route path="/privacy" element={<LegalPage type="privacy" />} />
                        <Route path="/terms" element={<LegalPage type="terms" />} />
                        <Route path="/subscription-policy" element={<LegalPage type="subscription" />} />
                        <Route path="/delivery-refund" element={<LegalPage type="delivery" />} />
                        <Route path="/preview-3d" element={<ModelPreviewPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/auth" element={<AuthPage />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/admin" element={<AdminLoginPage />} />
                        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                      </Routes>
                    </Suspense>
                  </div>
                  <Footer />
                  <FloatingContact />
                  <MobileCartBar />
                  <CartDrawer />
                  <FlyToCartOverlay />
                </div>
              </BrowserRouter>
            </CartProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </CatalogProvider>
    </I18nProvider>
  );
}

import React from 'react';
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
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CategoryPage from './pages/CategoryPage';
import MealPage from './pages/MealPage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import LegalPage from './pages/LegalPage';
import ModelPreviewPage from './pages/ModelPreviewPage';
import CheckoutPage from './pages/CheckoutPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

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
                  </div>
                  <Footer />
                  <FloatingContact />
                  <MobileCartBar />
                  <CartDrawer />
                </div>
              </BrowserRouter>
            </CartProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </CatalogProvider>
    </I18nProvider>
  );
}

import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ServicesPage from './pages/ServicesPage';
import GalleryPage from './pages/GalleryPage';
import SocialsPage from './pages/SocialsPage';
import ScrollToTop from './components/ScrollToTop';
import { LandingPageProvider, useLandingPage } from './context/LandingPageContext';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import BookingDrawer from './components/booking/BookingDrawer';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import LegalPage from './pages/LegalPage';
import ClientLoginPage from './pages/ClientLoginPage';
import AuditTracker from './components/AuditTracker';
import ProtectedRoute from './components/admin/ProtectedRoute';
import ProtectedBlogRoute from './components/blog/ProtectedBlogRoute';

const LoginPage     = lazy(() => import('./pages/admin/LoginPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const BlogEditorPage = lazy(() => import('./pages/BlogEditorPage'));

import MaintenancePage from './pages/MaintenancePage';

// Set to true to suspend public access, false to restore full site
const IS_SUSPENDED = false;

function LoaderRemover() {
  const { loading } = useLandingPage();

  useEffect(() => {
    if (!loading) {
      const loader = document.getElementById('app-loader');
      if (loader && !loader.classList.contains('fade-out')) {
        loader.classList.add('fade-out');
        const t = setTimeout(() => loader.remove(), 450);
        return () => clearTimeout(t);
      }
    }
  }, [loading]);

  return null;
}

function App() {
  if (IS_SUSPENDED) {
    return <MaintenancePage />;
  }

  return (
    <Router>
      <AuthProvider>
        <LandingPageProvider>
          <LoaderRemover />
          <BookingProvider>
            <div className="app">
              <ScrollToTop />
              <AuditTracker />
              <Routes>
                {/* Main Site Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/socials" element={<SocialsPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:id" element={<BlogPostPage />} />
                <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
                <Route path="/privacy" element={<LegalPage type="privacy" />} />
                <Route path="/terms-of-service" element={<LegalPage type="service" />} />
                <Route path="/terms-of-use" element={<LegalPage type="use" />} />
                <Route path="/login" element={<ClientLoginPage />} />
                
                {/* Blog Editor Portal Route */}
                <Route path="/blog-editor" element={
                  <ProtectedBlogRoute>
                    <Suspense fallback={null}>
                      <BlogEditorPage />
                    </Suspense>
                  </ProtectedBlogRoute>
                } />

                {/* Admin Dashboard Routes */}
                <Route path="/admin/login" element={
                  <Suspense fallback={null}>
                    <LoginPage />
                  </Suspense>
                } />
                <Route path="/admin/*" element={
                  <ProtectedRoute>
                    <Suspense fallback={null}>
                      <AdminDashboard />
                    </Suspense>
                  </ProtectedRoute>
                } />
              </Routes>

              {/* Booking Drawer — always mounted at root */}
              <BookingDrawer />
            </div>
          </BookingProvider>
        </LandingPageProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

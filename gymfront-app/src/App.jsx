// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CacheProvider } from './context/CacheContext';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LandingPage from './pages/LandingPage';
import { AttendanceProvider } from './context/AttendanceContext';

const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const GymSetup = lazy(() => import('./pages/GymSetup'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const PaymentSuccess = lazy(() => import('./pages/Paymentsuccess'));
const PaymentFailed = lazy(() => import('./pages/Paymentfailed'));
const LeadCaptureForm = lazy(() => import('./components/LeadCaptureForm'));
const WhatsAppLogs = lazy(() => import('./components/WhatsAppLogs'));
const InvoicePage = lazy(() => import('./pages/InvoicePage'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TrainerSchedule = lazy(() => import('./components/TrainerSchedule'));
const HistoricalInvoices = lazy(() => import('./pages/HistoricalInvoices'));
const FollowUpPage = lazy(() => import('./components/FollowUpPage'));
const AddOns = lazy(() => import('./pages/AddOns'));
const LiveDisplay = lazy(() => import('./pages/LiveDisplay'));

const PageLoader = () => (
  <div className="min-h-screen bg-light-surface flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
  </div>
);

function AdminRoute({ children }) {
  const { user, initialLoading } = useAuth();

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'super_admin') return <Navigate to="/dashboard" replace />;

  return children;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <CacheProvider>
            <AttendanceProvider>
              <div className="min-h-screen">
                <Toaster
                  position="top-right"
                  toastOptions={{
                    duration: 4000,
                    style: {
                      background: '#1e293b',
                      color: '#f1f5f9',
                      borderRadius: '12px',
                      border: '1px solid #334155',
                    },
                    success: {
                      duration: 3000,
                      iconTheme: { primary: '#10b981', secondary: '#fff' },
                    },
                    error: {
                      duration: 4000,
                      iconTheme: { primary: '#ef4444', secondary: '#fff' },
                    },
                  }}
                />

                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/pricing" element={<PricingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />

                    {/* Payment Result Routes (public — Razorpay redirects here) */}
                    <Route path="/payment/success" element={<PaymentSuccess />} />
                    <Route path="/payment/failed" element={<PaymentFailed />} />

                    {/* Public Lead Capture Form */}
                    <Route path="/lead-capture/:gymSlug" element={<LeadCaptureForm />} />
                    <Route path="/lead-form/:gymSlug" element={<LeadCaptureForm />} />

                    {/* Public invoice view */}
                    <Route path="/invoice/:memberId/:membershipId" element={<InvoicePage />} />
                    <Route path="/historical-invoices" element={<HistoricalInvoices />} />

                    {/* Protected Routes */}
                    <Route path="/gym-setup" element={<PrivateRoute><GymSetup /></PrivateRoute>} />
                    <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
                    <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
                    <Route path="/live-display" element={<PrivateRoute><LiveDisplay /></PrivateRoute>} />
                    
                    {/* Follow-Up Page Route */}
                    <Route path="/follow-ups" element={<PrivateRoute><FollowUpPage /></PrivateRoute>} />

                    <Route path="/admin" element={
                      <AdminRoute>
                        <AdminDashboard />
                      </AdminRoute>
                    } />

                    <Route path="/admin/whatsapp-chat" element={
                      <AdminRoute>
                        <AdminDashboard defaultTab="whatsapp-chat" />
                      </AdminRoute>
                    } />

                    <Route path="/admin/whatsapp-logs" element={
                      <AdminRoute>
                        <WhatsAppLogs />
                      </AdminRoute>
                    } />
                    <Route path="/add-ons" element={<AddOns />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </div>
            </AttendanceProvider>
          </CacheProvider>
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom'
import { useEffect, lazy, Suspense } from 'react'
import { LanguageProvider } from './context/LanguageContext'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import WhatsAppButton from './components/WhatsAppButton'
import Chatbot from './components/Chatbot'
import CookieBanner from './components/CookieBanner'

// Pages — lazy loaded for code splitting
const HomePage = lazy(() => import('./pages/HomePage'))
const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const GalleryPage = lazy(() => import('./pages/GalleryPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const AvisoLegalPage = lazy(() => import('./pages/AvisoLegalPage'))
const PoliticaCookiesPage = lazy(() => import('./pages/PoliticaCookiesPage'))

function PageLoader() {
  return (
    <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '32px', height: '2px', background: '#1f1814', animation: 'pulse 1s infinite' }} />
    </div>
  )
}

function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function Layout() {
  return (
    <>
      <ScrollReset />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <WhatsAppButton />
      <Chatbot />
      <CookieBanner />
    </>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="servicios" element={<ServicesPage />} />
              <Route path="servicios/:slug" element={<ServiceDetailPage />} />
              <Route path="sobre-nosotros" element={<AboutPage />} />
              <Route path="galeria" element={<GalleryPage />} />
              <Route path="contacto" element={<ContactPage />} />
              <Route path="reservar" element={<BookingPage />} />
              <Route path="reservar-cita" element={<BookingPage />} />
              <Route path="politica-privacitat" element={<PrivacyPage />} />
              <Route path="politica-privacidad" element={<PrivacyPage />} />
              <Route path="aviso-legal" element={<AvisoLegalPage />} />
              <Route path="politica-cookies" element={<PoliticaCookiesPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  )
}

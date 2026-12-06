import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import CustomerLayout from './components/CustomerLayout'
import Landing from './pages/Landing'
import Preview from './pages/Preview'
import Checkout from './pages/Checkout'
import Success from './pages/Success'
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const ManualPdf = lazy(() => import('./pages/admin/ManualPdf'))
const Outbox = lazy(() => import('./pages/admin/Outbox'))
const Texts = lazy(() => import('./pages/admin/Texts'))
const Orbs = lazy(() => import('./pages/admin/Orbs'))
const Settings = lazy(() => import('./pages/admin/Settings'))

export default function App() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<Landing />} />
        <Route path="reading" element={<Preview />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="success/:id" element={<Success />} />
      </Route>
      <Route path="admin" element={<Suspense fallback={null}><AdminLayout /></Suspense>}>
        <Route index element={<Navigate to="orders" replace />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="manual" element={<ManualPdf />} />
        <Route path="outbox" element={<Outbox />} />
        <Route path="texts" element={<Texts />} />
        <Route path="orbs" element={<Orbs />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

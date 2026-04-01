import { useState, useEffect } from 'react'
import { useAuth } from './hooks/useAuth'
import { useSkus } from './hooks/useSkus'
import { useSalesOrders } from './hooks/useSalesOrders'
import { useInboundInventory } from './hooks/useInboundInventory'
import Auth from './components/Auth'
import ResetPassword from './components/ResetPassword'
import Layout from './components/Layout'
import Dashboard from './components/Dashboard'
import OrdersInventory from './components/OrdersInventory'
import SkuManagement from './components/SkuManagement'

export default function App() {
  const { session, loading: authLoading, signIn, signUp, signOut, resetPassword, updatePassword } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [isRecovery, setIsRecovery] = useState(false)

  useEffect(() => {
    // Detect password recovery flow from Supabase email link
    const hashParams = new URLSearchParams(window.location.hash.substring(1))
    const queryParams = new URLSearchParams(window.location.search)
    if (hashParams.get('type') === 'recovery' || queryParams.get('type') === 'recovery') {
      setIsRecovery(true)
    }
  }, [])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }

  // Show reset password form when user arrives via recovery link
  if (isRecovery && session) {
    return <ResetPassword onUpdatePassword={updatePassword} />
  }

  if (!session) {
    return <Auth onSignIn={signIn} onSignUp={signUp} onResetPassword={resetPassword} />
  }

  return <AuthenticatedApp page={page} setPage={setPage} signOut={signOut} />
}

function AuthenticatedApp({ page, setPage, signOut }) {
  const { skus, createSku, updateSku, deleteSku, bulkCreateSkus } = useSkus()
  const { orders, createOrders } = useSalesOrders()
  const { inbound, createInbound } = useInboundInventory()

  return (
    <Layout
      page={page}
      setPage={setPage}
      skus={skus}
      onCreateOrder={createOrders}
      onCreateInbound={createInbound}
      onSignOut={signOut}
    >
      {page === 'dashboard' && (
        <Dashboard skus={skus} salesOrders={orders} inboundInventory={inbound} />
      )}
      {page === 'orders' && (
        <OrdersInventory skus={skus} salesOrders={orders} inboundInventory={inbound} />
      )}
      {page === 'skus' && (
        <SkuManagement
          skus={skus}
          onCreate={createSku}
          onUpdate={updateSku}
          onDelete={deleteSku}
          onBulkCreate={bulkCreateSkus}
        />
      )}
    </Layout>
  )
}

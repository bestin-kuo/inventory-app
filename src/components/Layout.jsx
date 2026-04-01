import { useState } from 'react'
import SalesOrderModal from './SalesOrderModal'
import InboundModal from './InboundModal'

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'orders', label: 'Orders & Inventory' },
  { key: 'skus', label: 'SKU Management' },
]

export default function Layout({ page, setPage, skus, onCreateOrder, onCreateInbound, onSignOut, children }) {
  const [showSalesModal, setShowSalesModal] = useState(false)
  const [showInboundModal, setShowInboundModal] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-6">
              <h1 className="text-lg font-bold text-gray-900 shrink-0">Inventory Monitor</h1>
              <nav className="hidden sm:flex gap-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setPage(item.key)}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      page === item.key
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSalesModal(true)}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
              >
                + Sales Order
              </button>
              <button
                onClick={() => setShowInboundModal(true)}
                className="px-3 py-1.5 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
              >
                + Inbound
              </button>
              <button
                onClick={onSignOut}
                className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700"
              >
                Sign Out
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          <div className="sm:hidden flex gap-1 pb-2 overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                onClick={() => setPage(item.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  page === item.key
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>

      {showSalesModal && (
        <SalesOrderModal
          skus={skus}
          onSave={onCreateOrder}
          onClose={() => setShowSalesModal(false)}
        />
      )}
      {showInboundModal && (
        <InboundModal
          skus={skus}
          onSave={onCreateInbound}
          onClose={() => setShowInboundModal(false)}
        />
      )}
    </div>
  )
}

import { useState, useMemo } from 'react'

const STATUS_LABELS = {
  pending: 'Pending',
  shipped: 'Shipped',
  delivered: 'Delivered',
  in_production: 'In Production',
  in_transit: 'In Transit',
  received: 'Received',
}

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-green-100 text-green-800',
  in_production: 'bg-orange-100 text-orange-800',
  in_transit: 'bg-purple-100 text-purple-800',
  received: 'bg-green-100 text-green-800',
}

export default function OrdersInventory({ skus, salesOrders, inboundInventory }) {
  const [skuFilter, setSkuFilter] = useState('')
  const [poFilter, setPoFilter] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const combined = useMemo(() => {
    const skuMap = Object.fromEntries(skus.map((s) => [s.id, s.name]))

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)

    const sales = salesOrders.map((o) => ({
      id: o.id,
      type: 'Sales Order',
      sku_id: o.sku_id,
      sku_name: o.skus?.name || skuMap[o.sku_id] || '—',
      po_number: o.po_number,
      country: o.country || '—',
      quantity: o.quantity,
      order_date: o.order_date,
      etd: o.etd,
      status: o.status,
      autoUpdated: o.auto_updated_at ? new Date(o.auto_updated_at) > cutoff : false,
    }))

    const inbound = inboundInventory.map((i) => ({
      id: i.id,
      type: 'Inbound',
      sku_id: i.sku_id,
      sku_name: i.skus?.name || skuMap[i.sku_id] || '—',
      po_number: '—',
      country: '—',
      quantity: i.quantity,
      order_date: '—',
      etd: i.etd,
      status: i.status,
      autoUpdated: i.auto_updated_at ? new Date(i.auto_updated_at) > cutoff : false,
    }))

    let rows = [...sales, ...inbound]

    if (skuFilter) rows = rows.filter((r) => r.sku_id === skuFilter)
    if (poFilter) rows = rows.filter((r) => r.po_number !== '—' && r.po_number.toLowerCase().includes(poFilter.toLowerCase()))
    if (countryFilter) rows = rows.filter((r) => r.country.toLowerCase().includes(countryFilter.toLowerCase()))
    if (statusFilter) rows = rows.filter((r) => r.status === statusFilter)

    rows.sort((a, b) => (a.etd > b.etd ? -1 : 1))
    return rows
  }, [skus, salesOrders, inboundInventory, skuFilter, poFilter, countryFilter, statusFilter])

  const allStatuses = [...new Set([...salesOrders.map((o) => o.status), ...inboundInventory.map((i) => i.status)])]

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={skuFilter}
          onChange={(e) => setSkuFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="">All SKUs</option>
          {skus.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <input
          placeholder="Filter by PO#..."
          value={poFilter}
          onChange={(e) => setPoFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm"
        />

        <input
          placeholder="Filter by country..."
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {allStatuses.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
          ))}
        </select>

        {(skuFilter || poFilter || countryFilter || statusFilter) && (
          <button
            onClick={() => { setSkuFilter(''); setPoFilter(''); setCountryFilter(''); setStatusFilter('') }}
            className="text-sm text-blue-600 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">PO #</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Country</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Qty</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ETD</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {combined.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-gray-500">
                  No records found.
                </td>
              </tr>
            )}
            {combined.map((row) => (
              <tr key={`${row.type}-${row.id}`} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                    row.type === 'Sales Order' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'
                  }`}>
                    {row.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.sku_name}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{row.po_number}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{row.country}</td>
                <td className="px-4 py-3 text-sm text-right font-medium">{row.quantity}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{row.order_date}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{row.etd}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[row.status] || 'bg-gray-100 text-gray-800'}`}>
                    {STATUS_LABELS[row.status] || row.status}
                  </span>
                  {row.autoUpdated && (
                    <span title="Auto-updated by scheduled job" className="ml-1.5 inline-block text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-medium">
                      auto
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

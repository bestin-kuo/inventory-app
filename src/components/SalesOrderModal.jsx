import { useState } from 'react'

export default function SalesOrderModal({ skus, onSave, onClose }) {
  const [shared, setShared] = useState({
    po_number: '',
    country: '',
    order_date: new Date().toISOString().split('T')[0],
    etd: '',
    status: 'pending',
  })
  const [skuRows, setSkuRows] = useState([{ sku_id: '', quantity: '' }])
  const [etdWarning, setEtdWarning] = useState(false)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const setSharedField = (field, value) => {
    setShared((f) => ({ ...f, [field]: value }))
    if (field === 'etd') setEtdWarning(false)
  }

  const updateRow = (index, field, value) => {
    setSkuRows((rows) => rows.map((r, i) => i === index ? { ...r, [field]: value } : r))
  }

  const addRow = () => setSkuRows((rows) => [...rows, { sku_id: '', quantity: '' }])

  const removeRow = (index) => {
    if (skuRows.length === 1) return
    setSkuRows((rows) => rows.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!shared.etd) {
      setEtdWarning(true)
      return
    }
    setSaving(true)
    setError(null)

    const payloads = skuRows.map((row) => ({
      sku_id: row.sku_id,
      quantity: parseInt(row.quantity, 10),
      po_number: shared.po_number,
      country: shared.country,
      order_date: shared.order_date,
      etd: shared.etd,
      status: shared.status,
    }))

    const { error: err } = await onSave(payloads)
    if (err) {
      setError(err.message)
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">New Sales Order</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Shared fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PO Number *</label>
              <input
                required
                value={shared.po_number}
                onChange={(e) => setSharedField('po_number', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
              <input
                value={shared.country}
                onChange={(e) => setSharedField('country', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Order Date *</label>
              <input
                type="date"
                required
                value={shared.order_date}
                onChange={(e) => setSharedField('order_date', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ETD *</label>
              <input
                type="date"
                value={shared.etd}
                onChange={(e) => setSharedField('etd', e.target.value)}
                className={`w-full border rounded-md px-3 py-2 text-sm ${etdWarning ? 'border-red-500 ring-2 ring-red-200' : 'border-gray-300'}`}
              />
              {etdWarning && <p className="text-xs text-red-600 mt-1">ETD is required</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={shared.status}
              onChange={(e) => setSharedField('status', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>

          {/* SKU rows */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">SKUs *</label>
              <button
                type="button"
                onClick={addRow}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                + Add SKU
              </button>
            </div>
            <div className="space-y-2">
              {skuRows.map((row, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select
                    required
                    value={row.sku_id}
                    onChange={(e) => updateRow(i, 'sku_id', e.target.value)}
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="">Select SKU</option>
                    {skus.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Qty"
                    value={row.quantity}
                    onChange={(e) => updateRow(i, 'quantity', e.target.value)}
                    className="w-24 border border-gray-300 rounded-md px-3 py-2 text-sm"
                  />
                  {skuRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="text-gray-400 hover:text-red-500 text-lg leading-none px-1"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : `Save Order${skuRows.length > 1 ? ` (${skuRows.length} SKUs)` : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

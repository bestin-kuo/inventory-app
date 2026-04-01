import { useState } from 'react'

export default function InboundModal({ skus, onSave, onClose }) {
  const [form, setForm] = useState({
    sku_id: '',
    quantity: '',
    etd: '',
    status: 'in_production',
  })
  const [etdWarning, setEtdWarning] = useState(false)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }))
    if (field === 'etd') setEtdWarning(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.etd) {
      setEtdWarning(true)
      return
    }
    setSaving(true)
    setError(null)

    const payload = {
      ...form,
      quantity: parseInt(form.quantity, 10),
    }

    const { error: err } = await onSave(payload)
    if (err) {
      setError(err.message)
      setSaving(false)
    } else {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">New Inbound Inventory</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
            <select
              required
              value={form.sku_id}
              onChange={(e) => set('sku_id', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="">Select SKU</option>
              {skus.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
              <input
                type="number"
                required
                min="1"
                value={form.quantity}
                onChange={(e) => set('quantity', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="in_production">In Production</option>
                <option value="in_transit">In Transit</option>
                <option value="received">Received</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ETD *</label>
            <input
              type="date"
              value={form.etd}
              onChange={(e) => set('etd', e.target.value)}
              className={`w-full border rounded-md px-3 py-2 text-sm ${etdWarning ? 'border-red-500 ring-2 ring-red-200' : 'border-gray-300'}`}
            />
            {etdWarning && (
              <p className="text-xs text-red-600 mt-1">ETD is required</p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Inbound'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

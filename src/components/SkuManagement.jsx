import { useState, useRef } from 'react'
import Papa from 'papaparse'

export default function SkuManagement({ skus, onCreate, onUpdate, onDelete, onBulkCreate }) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', factory: '', moq: '', lead_time_days: '', current_stock: '' })
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [csvPreview, setCsvPreview] = useState(null)
  const [csvImporting, setCsvImporting] = useState(false)
  const fileRef = useRef()

  const resetForm = () => {
    setForm({ name: '', moq: '', lead_time_days: '', current_stock: '' })
    setEditingId(null)
    setShowForm(false)
    setError(null)
  }

  const startEdit = (sku) => {
    setForm({
      name: sku.name,
      factory: sku.factory || '',
      moq: String(sku.moq),
      lead_time_days: String(sku.lead_time_days),
      current_stock: String(sku.current_stock),
    })
    setEditingId(sku.id)
    setShowForm(true)
    setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const factoryVal = form.factory.trim()
    const payload = {
      name: form.name.trim(),
      moq: parseInt(form.moq, 10) || 0,
      lead_time_days: parseInt(form.lead_time_days, 10) || 0,
      current_stock: parseInt(form.current_stock, 10) || 0,
      ...(factoryVal ? { factory: factoryVal } : {}),
    }

    const { error: err } = editingId
      ? await onUpdate(editingId, payload)
      : await onCreate(payload)

    if (err) {
      setError(err.message)
      setSaving(false)
    } else {
      resetForm()
      setSaving(false)
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete SKU "${name}"? This will also delete all related orders and inventory.`)) return
    const { error: err } = await onDelete(id)
    if (err) alert(err.message)
  }

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data
          .map((row) => {
            const factory = (row.factory || row.Factory || '').trim()
            return {
              name: (row.name || row.Name || row.SKU || row.sku || '').trim(),
              moq: parseInt(row.moq || row.MOQ || '0', 10) || 0,
              lead_time_days: parseInt(row.lead_time_days || row['Lead Time'] || row.lead_time || '0', 10) || 0,
              current_stock: parseInt(row.current_stock || row['Current Stock'] || row.stock || '0', 10) || 0,
              ...(factory ? { factory } : {}),
            }
          })
          .filter((r) => r.name)

        setCsvPreview(rows)
      },
      error: () => {
        alert('Failed to parse CSV file.')
      },
    })

    e.target.value = ''
  }

  const importCsv = async () => {
    if (!csvPreview?.length) return
    setCsvImporting(true)
    const { error: err } = await onBulkCreate(csvPreview)
    if (err) alert(err.message)
    setCsvPreview(null)
    setCsvImporting(false)
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700"
        >
          + New SKU
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="px-4 py-2 bg-gray-600 text-white rounded-md text-sm font-medium hover:bg-gray-700"
        >
          Import CSV
        </button>
        <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvFile} className="hidden" />
      </div>

      {csvPreview && (
        <div className="mb-6 bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-semibold mb-2">CSV Preview — {csvPreview.length} SKUs</h3>
          <div className="max-h-48 overflow-y-auto mb-3">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 uppercase">
                  <th className="pb-2">Name</th>
                  <th className="pb-2">MOQ</th>
                  <th className="pb-2">Lead Time</th>
                  <th className="pb-2">Stock</th>
                </tr>
              </thead>
              <tbody>
                {csvPreview.slice(0, 20).map((row, i) => (
                  <tr key={i} className="border-t border-gray-100">
                    <td className="py-1">{row.name}</td>
                    <td className="py-1">{row.moq}</td>
                    <td className="py-1">{row.lead_time_days}</td>
                    <td className="py-1">{row.current_stock}</td>
                  </tr>
                ))}
                {csvPreview.length > 20 && (
                  <tr><td colSpan={4} className="py-1 text-gray-400">...and {csvPreview.length - 20} more</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex gap-3">
            <button
              onClick={importCsv}
              disabled={csvImporting}
              className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {csvImporting ? 'Importing...' : `Import ${csvPreview.length} SKUs`}
            </button>
            <button onClick={() => setCsvPreview(null)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
              Cancel
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="mb-6 bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-semibold mb-3">{editingId ? 'Edit SKU' : 'New SKU'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Factory</label>
              <input
                value={form.factory}
                onChange={(e) => setForm((f) => ({ ...f, factory: e.target.value }))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">MOQ</label>
              <input
                type="number"
                min="0"
                value={form.moq}
                onChange={(e) => setForm((f) => ({ ...f, moq: e.target.value }))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Lead Time (days)</label>
              <input
                type="number"
                min="0"
                value={form.lead_time_days}
                onChange={(e) => setForm((f) => ({ ...f, lead_time_days: e.target.value }))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Current Stock</label>
              <input
                type="number"
                min="0"
                value={form.current_stock}
                onChange={(e) => setForm((f) => ({ ...f, current_stock: e.target.value }))}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
            <div className="col-span-full flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
              </button>
              <button type="button" onClick={resetForm} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Factory</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">MOQ</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Lead Time</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Current Stock</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {skus.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">
                  No SKUs yet. Create one or import from CSV.
                </td>
              </tr>
            )}
            {skus.map((sku) => (
              <tr key={sku.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{sku.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{sku.factory || <span className="text-gray-300">—</span>}</td>
                <td className="px-6 py-4 text-sm text-gray-600 text-right">{sku.moq}</td>
                <td className="px-6 py-4 text-sm text-gray-600 text-right">{sku.lead_time_days}d</td>
                <td className="px-6 py-4 text-sm font-medium text-right">{sku.current_stock}</td>
                <td className="px-6 py-4 text-sm text-right space-x-2">
                  <button onClick={() => startEdit(sku)} className="text-blue-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(sku.id, sku.name)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

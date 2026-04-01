import { useMemo } from 'react'
import { computeProjections } from '../utils/projections'

export default function Dashboard({ skus, salesOrders, inboundInventory }) {
  const projections = useMemo(
    () => computeProjections(skus, salesOrders, inboundInventory),
    [skus, salesOrders, inboundInventory]
  )

  const restockSkus = projections.filter((p) => p.needsRestock)

  const autoUpdatedCount = useMemo(() => {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const salesCount = salesOrders.filter((o) => o.auto_updated_at && new Date(o.auto_updated_at) > cutoff).length
    const inboundCount = inboundInventory.filter((i) => i.auto_updated_at && new Date(i.auto_updated_at) > cutoff).length
    return salesCount + inboundCount
  }, [salesOrders, inboundInventory])

  const cellClass = (level) => {
    if (level === 'red') return 'bg-red-100 text-red-800 font-semibold'
    if (level === 'yellow') return 'bg-yellow-100 text-yellow-800 font-semibold'
    return ''
  }

  return (
    <div>
      {autoUpdatedCount > 0 && (
        <div className="mb-4 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-gray-600">
          <span>🕐</span>
          <span>
            <strong>{autoUpdatedCount} record{autoUpdatedCount > 1 ? 's' : ''}</strong> were automatically updated to their final status today based on ETD.
          </span>
        </div>
      )}

      {restockSkus.length > 0 && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-semibold text-sm mb-2">
            Restock Alert — {restockSkus.length} SKU{restockSkus.length > 1 ? 's' : ''} need restocking
          </h3>
          <div className="flex flex-wrap gap-2">
            {restockSkus.map((s) => (
              <span key={s.id} className="inline-flex items-center bg-red-600 text-white text-xs font-medium px-2.5 py-1 rounded-full">
                {s.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">MOQ</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Current Stock</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">30-Day Projected</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">60-Day Projected</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {projections.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                  No SKUs yet. Add SKUs in the SKU Management page.
                </td>
              </tr>
            )}
            {projections.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {row.name}
                  {row.needsRestock && (
                    <span className="ml-2 inline-flex items-center bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                      RESTOCK
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">{row.moq}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">{row.current_stock}</td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm text-right ${cellClass(row.warning30)}`}>
                  {row.projected30}
                </td>
                <td className={`px-6 py-4 whitespace-nowrap text-sm text-right ${cellClass(row.warning60)}`}>
                  {row.projected60}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

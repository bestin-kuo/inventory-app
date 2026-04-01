export function computeProjections(skus, salesOrders, inboundInventory) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const day30 = new Date(today)
  day30.setDate(day30.getDate() + 30)

  const day60 = new Date(today)
  day60.setDate(day60.getDate() + 60)

  return skus.map((sku) => {
    const skuSales = salesOrders.filter(
      (o) => o.sku_id === sku.id && o.status !== 'shipped' && o.status !== 'delivered'
    )
    const skuInbound = inboundInventory.filter(
      (i) => i.sku_id === sku.id && i.status !== 'received'
    )

    const salesWithin30 = skuSales
      .filter((o) => new Date(o.etd) <= day30)
      .reduce((sum, o) => sum + o.quantity, 0)

    const salesWithin60 = skuSales
      .filter((o) => new Date(o.etd) <= day60)
      .reduce((sum, o) => sum + o.quantity, 0)

    const inboundWithin30 = skuInbound
      .filter((i) => new Date(i.etd) <= day30)
      .reduce((sum, i) => sum + i.quantity, 0)

    const inboundWithin60 = skuInbound
      .filter((i) => new Date(i.etd) <= day60)
      .reduce((sum, i) => sum + i.quantity, 0)

    const projected30 = sku.current_stock + inboundWithin30 - salesWithin30
    const projected60 = sku.current_stock + inboundWithin60 - salesWithin60

    return {
      ...sku,
      projected30,
      projected60,
      needsRestock: projected60 <= 0,
      warning30: projected30 <= 0 ? 'red' : projected30 < sku.moq ? 'yellow' : null,
      warning60: projected60 <= 0 ? 'red' : projected60 < sku.moq ? 'yellow' : null,
    }
  })
}

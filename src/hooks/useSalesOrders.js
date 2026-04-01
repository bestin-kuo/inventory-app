import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useSalesOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data, error } = await supabase
      .from('sales_orders')
      .select('*, skus(name)')
      .order('etd', { ascending: true })
    if (!error) setOrders(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()

    const channel = supabase
      .channel('sales-orders-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_orders' }, () => {
        fetch()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetch])

  const createOrder = async (order) => {
    const { data, error } = await supabase.from('sales_orders').insert(order).select().single()
    return { data, error }
  }

  const createOrders = async (ordersArray) => {
    const { data, error } = await supabase.from('sales_orders').insert(ordersArray).select()
    return { data, error }
  }

  const updateOrder = async (id, updates) => {
    const { data, error } = await supabase.from('sales_orders').update(updates).eq('id', id).select().single()
    return { data, error }
  }

  const deleteOrder = async (id) => {
    const { error } = await supabase.from('sales_orders').delete().eq('id', id)
    return { error }
  }

  return { orders, loading, createOrder, createOrders, updateOrder, deleteOrder, refetch: fetch }
}

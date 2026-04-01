import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useInboundInventory() {
  const [inbound, setInbound] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data, error } = await supabase
      .from('inbound_inventory')
      .select('*, skus(name)')
      .order('etd', { ascending: true })
    if (!error) setInbound(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()

    const channel = supabase
      .channel('inbound-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inbound_inventory' }, () => {
        fetch()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetch])

  const createInbound = async (record) => {
    const { data, error } = await supabase.from('inbound_inventory').insert(record).select().single()
    return { data, error }
  }

  const updateInbound = async (id, updates) => {
    const { data, error } = await supabase.from('inbound_inventory').update(updates).eq('id', id).select().single()
    return { data, error }
  }

  const deleteInbound = async (id) => {
    const { error } = await supabase.from('inbound_inventory').delete().eq('id', id)
    return { error }
  }

  return { inbound, loading, createInbound, updateInbound, deleteInbound, refetch: fetch }
}

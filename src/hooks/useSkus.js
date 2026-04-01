import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useSkus() {
  const [skus, setSkus] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data, error } = await supabase
      .from('skus')
      .select('*')
      .order('name')
    if (!error) setSkus(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()

    const channel = supabase
      .channel('skus-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'skus' }, () => {
        fetch()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [fetch])

  const createSku = async (sku) => {
    const { data, error } = await supabase.from('skus').insert(sku).select().single()
    return { data, error }
  }

  const updateSku = async (id, updates) => {
    const { data, error } = await supabase.from('skus').update(updates).eq('id', id).select().single()
    return { data, error }
  }

  const deleteSku = async (id) => {
    const { error } = await supabase.from('skus').delete().eq('id', id)
    return { error }
  }

  const bulkCreateSkus = async (rows) => {
    const { data, error } = await supabase.from('skus').insert(rows).select()
    return { data, error }
  }

  return { skus, loading, createSku, updateSku, deleteSku, bulkCreateSkus, refetch: fetch }
}

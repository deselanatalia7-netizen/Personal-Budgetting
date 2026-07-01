import { supabase } from '../lib/supabaseClient';
import { mockSupabase } from '../lib/mockSupabase';
import { useAuth } from '../context/AuthContext';

export const useSupabase = () => {
  const auth = useAuth();
  
  // Gunakan mockSupabase client jika berada dalam mode guest
  const client = auth.isGuestMode ? mockSupabase : supabase;
  
  return {
    supabase: client as any,
    ...auth,
    // Helper untuk mengekstrak tenant UUID (user_id) secara cepat
    tenantId: auth.user?.id || null,
  };
};

import { supabase } from '../supabaseClient';

const requireSupabase = () => {
  if (!supabase) {
    // eslint-disable-next-line no-console
    console.error('Supabase is not configured. Check REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY in react/frontend/.env and restart npm start.');
    return null;
  }

  return supabase;
};

export const SPEED_CHANGE_TYPE = {
  UPGRADE: 'upgrade',
  DOWNGRADE: 'downgrade',
};

export const isSpeedChangePaidNow = (req) => {
  return req?.change_type === SPEED_CHANGE_TYPE.DOWNGRADE && (req?.penalty_fee ?? 0) > 0;
};

export const listSpeedChangeRequests = async () => {
  const client = requireSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('speed_change_requests')
    .select(
      'id, user_id, subscription_id, code_request, current_package, new_package, change_type, current_monthly_price, new_monthly_price, penalty_fee, status, notes, created_at, updated_at, completed_at, subscriptions(code_client, full_name, phone1, package, status)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur lors du chargement des speed_change_requests (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

export const getSpeedChangeRequestById = async (id) => {
  const client = requireSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('speed_change_requests')
    .select(
      'id, user_id, subscription_id, code_request, current_package, new_package, change_type, current_monthly_price, new_monthly_price, penalty_fee, status, notes, created_at, updated_at, completed_at, subscriptions(code_client, full_name, phone1, phone2, email, package, status)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement speed_change_request (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

export const updateSpeedChangeRequestStatus = async (id, status) => {
  const client = requireSupabase();
  if (!client) throw new Error('Supabase is not configured');

  const { data, error } = await client
    .from('speed_change_requests')
    .update({ status })
    .eq('id', id)
    .select(
      'id, user_id, subscription_id, code_request, current_package, new_package, change_type, current_monthly_price, new_monthly_price, penalty_fee, status, notes, created_at, updated_at, completed_at'
    )
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur update speed_change_request status (Supabase):', error);
    throw error;
  }

  return data;
};

export const getLatestPaymentForSpeedChange = async (speedChangeRequestId) => {
  const client = requireSupabase();
  if (!client) return null;

  if (!speedChangeRequestId) return null;

  const { data, error } = await client
    .from('payments')
    .select('id, subscription_id, user_id, amount_mru, method, status, proof_url, rejection_reason, created_at, validated_at, validated_by, reference_type, reference_id')
    .eq('reference_type', 'speed_change')
    .eq('reference_id', speedChangeRequestId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement paiement speed_change (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

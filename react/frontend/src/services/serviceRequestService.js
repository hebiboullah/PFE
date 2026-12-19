import { supabase } from '../supabaseClient';

const requireSupabase = () => {
  if (!supabase) {
    // eslint-disable-next-line no-console
    console.error('Supabase is not configured. Check REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY in react/frontend/.env and restart npm start.');
    return null;
  }

  return supabase;
};

export const SERVICE_REQUEST_STATUS = {
  EN_ATTENTE: 'en_attente',
  EN_COURS: 'en_cours',
  TERMINE: 'termine',
  ANNULE: 'annule',
};

export const isServiceRequestPaidNow = (request) => {
  const type = request?.request_type;
  return type === 'achat_modem' || type === 'transfert_ligne';
};

export const getServiceRequestExpectedAmount = (request) => {
  const type = request?.request_type;
  if (type === 'achat_modem') return 1000;
  if (type === 'transfert_ligne') return 420;
  return 0;
};

export const listServiceRequests = async () => {
  const client = requireSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('service_requests')
    .select(
      'id, user_id, subscription_id, request_type, status, code_request, notes, new_address, new_gps_coordinates, monthly_fee, ip_address, voip_number, created_at, updated_at, completed_at, subscriptions(code_client, full_name, phone1, package, status)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur lors du chargement des service_requests (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

export const getServiceRequestById = async (id) => {
  const client = requireSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('service_requests')
    .select(
      'id, user_id, subscription_id, request_type, status, code_request, notes, new_address, new_gps_coordinates, monthly_fee, ip_address, voip_number, created_at, updated_at, completed_at, subscriptions(code_client, full_name, phone1, phone2, email, package, status)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement service_request (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

export const updateServiceRequestStatus = async (id, status) => {
  const client = requireSupabase();
  if (!client) throw new Error('Supabase is not configured');

  const { data, error } = await client
    .from('service_requests')
    .update({ status })
    .eq('id', id)
    .select(
      'id, user_id, subscription_id, request_type, status, code_request, notes, new_address, new_gps_coordinates, monthly_fee, ip_address, voip_number, created_at, updated_at, completed_at'
    )
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur update service_request status (Supabase):', error);
    throw error;
  }

  return data;
};

export const getLatestPaymentForServiceRequest = async (serviceRequestId) => {
  const client = requireSupabase();
  if (!client) return null;

  if (!serviceRequestId) return null;

  const { data, error } = await client
    .from('payments')
    .select('id, subscription_id, user_id, amount_mru, method, status, proof_url, rejection_reason, created_at, validated_at, validated_by, reference_type, reference_id')
    .eq('reference_type', 'service_request')
    .eq('reference_id', serviceRequestId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement paiement service_request (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

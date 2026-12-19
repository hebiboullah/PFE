import { supabase } from '../supabaseClient';

const requireSupabase = () => {
  if (!supabase) {
    // eslint-disable-next-line no-console
    console.error('Supabase is not configured. Check REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY in react/frontend/.env and restart npm start.');
    return null;
  }

  return supabase;
};

/**
 * Récupérer toutes les demandes d'installation
 * @returns {Promise<Array>} Liste des demandes
 */
export const getAllInstallationRequests = async () => {
  const client = requireSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('subscriptions')
    .select(
      'id, type, full_name, phone1, package, status, code_client, created_at, address, gps_latitude, gps_longitude, assigned_box_id, assigned_port_id, assigned_port_number, assigned_distance_m, assigned_at, constitution_zone, constitution_sub, constitution_port, ont_device_id'
    )
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur lors de la récupération des demandes (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

/**
 * Récupérer une demande spécifique par ID
 * @param {string} id - ID de la demande
 * @returns {Promise<Object>} Détails de la demande
 */
export const getInstallationRequestById = async (id) => {
  const client = requireSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('subscriptions')
    .select(
      'id, type, full_name, phone1, phone2, email, nni, identity_type, identity_photo_url, bill_type, bill_photo_url, package, status, code_client, created_at, address, gps_latitude, gps_longitude, assigned_box_id, assigned_port_id, assigned_port_number, assigned_distance_m, assigned_at, team_notified_at, team_arrived_at, installation_completed_at, team_not_arrived_reported_at, service_rating, service_feedback, feedback_submitted_at, constitution_zone, constitution_sub, constitution_port, ont_device_id'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error(`Erreur lors de la récupération de la demande ${id} (Supabase):`, error);
    throw error;
  }

  return data;
};

export const getLatestPaymentForSubscription = async (subscriptionId) => {
  const client = requireSupabase();
  if (!client) return null;

  if (!subscriptionId) return null;

  const { data, error } = await client
    .from('payments')
    .select('id, subscription_id, user_id, amount_mru, method, status, proof_url, rejection_reason, created_at, validated_at, validated_by')
    .eq('subscription_id', subscriptionId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Erreur chargement paiement (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

export const listPaymentsForSubscription = async (subscriptionId) => {
  const client = requireSupabase();
  if (!client) return [];

  if (!subscriptionId) return [];

  const { data, error } = await client
    .from('payments')
    .select('id, subscription_id, user_id, amount_mru, method, status, proof_url, rejection_reason, created_at, validated_at, validated_by')
    .eq('subscription_id', subscriptionId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Erreur chargement paiements (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

export const validatePayment = async (paymentId) => {
  const client = requireSupabase();
  if (!client) throw new Error('Supabase is not configured');

  if (!paymentId) throw new Error('Missing paymentId');

  const { data, error } = await client.rpc('backoffice_validate_payment', {
    p_payment_id: paymentId,
  });

  if (error) {
    console.error('Erreur validation paiement (RPC):', error);
    throw error;
  }

  return data;
};

export const rejectPayment = async (paymentId, reason) => {
  const client = requireSupabase();
  if (!client) throw new Error('Supabase is not configured');

  if (!paymentId) throw new Error('Missing paymentId');

  const { data, error } = await client.rpc('backoffice_reject_payment', {
    p_payment_id: paymentId,
    p_reason: reason ?? null,
  });

  if (error) {
    console.error('Erreur rejet paiement (RPC):', error);
    throw error;
  }

  return data;
};

export const listAvailableOntDevices = async () => {
  const client = requireSupabase();
  if (!client) {
    throw new Error('Supabase is not configured');
  }

  const { data, error } = await client
    .from('ont_devices')
    .select('id, serial, status')
    .eq('status', 'available')
    .order('serial', { ascending: true });

  if (error) {
    console.error('Erreur lors du chargement des ONT:', error);
    throw error;
  }

  return data ?? [];
};

export const getOntDeviceById = async (ontDeviceId) => {
  const client = requireSupabase();
  if (!client) {
    throw new Error('Supabase is not configured');
  }

  if (!ontDeviceId) return null;

  const { data, error } = await client
    .from('ont_devices')
    .select('id, serial, status, assigned_subscription_id, assigned_at')
    .eq('id', ontDeviceId)
    .maybeSingle();

  if (error) {
    console.error('Erreur lors du chargement de l\'ONT:', error);
    throw error;
  }

  return data ?? null;
};

export const markSubscriptionEquipeEnRoute = async (
  subscriptionId,
  { constitution_zone, constitution_sub, constitution_port, ont_device_id }
) => {
  const client = requireSupabase();
  if (!client) {
    throw new Error('Supabase is not configured');
  }

  const { data, error } = await client.rpc('mark_subscription_equipe_en_route', {
    p_subscription_id: subscriptionId,
    p_constitution_zone: constitution_zone,
    p_constitution_sub: constitution_sub,
    p_constitution_port: constitution_port,
    p_ont_device_id: ont_device_id,
  });

  if (error) {
    console.error('Erreur lors du passage équipe en route (RPC):', error);
    throw error;
  }

  return data;
};

/**
 * Filtrer les demandes par statut
 * @param {string} status - Statut à filtrer
 * @returns {Promise<Array>} Liste filtrée des demandes
 */
export const filterInstallationRequests = async (status) => {
  const client = requireSupabase();
  if (!client) return [];

  const query = client
    .from('subscriptions')
    .select(
      'id, type, full_name, phone1, package, status, code_client, created_at, address, gps_latitude, gps_longitude, assigned_box_id, assigned_port_id, assigned_port_number, assigned_distance_m, assigned_at, constitution_zone, constitution_sub, constitution_port, ont_device_id'
    )
    .order('created_at', { ascending: false });

  const { data, error } = await query.eq('status', status);

  if (error) {
    console.error('Erreur lors du filtrage des demandes (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

/**
 * Mettre à jour le statut d'une demande
 * @param {string} id - ID de la demande
 * @param {Object} data - Données à mettre à jour
 * @returns {Promise<Object>} Demande mise à jour
 */
export const updateInstallationRequestStatus = async (id, data) => {
  const client = requireSupabase();
  if (!client) return null;

  const status = data?.status;
  if (!status) {
    throw new Error('Missing status');
  }

  const { data: updated, error } = await client
    .from('subscriptions')
    .update({ status })
    .eq('id', id)
    .select(
      'id, type, full_name, phone1, package, status, code_client, created_at, address, gps_latitude, gps_longitude, assigned_box_id, assigned_port_id, assigned_port_number, assigned_distance_m, assigned_at'
    )
    .maybeSingle();

  if (error) {
    console.error('Erreur lors de la mise à jour du statut (Supabase):', error);
    throw error;
  }

  return updated;
};

export const retryAssignment = async (subscriptionId, radiusM = 350) => {
  const client = requireSupabase();
  if (!client) {
    throw new Error('Supabase is not configured');
  }

  if (!subscriptionId) {
    throw new Error('Missing subscriptionId');
  }

  const { data, error } = await client.rpc('assign_nearest_subbox_port', {
    p_subscription_id: subscriptionId,
    p_radius_m: radiusM,
  });

  if (error) {
    console.error('Erreur lors du réessai attribution (Supabase RPC):', error);
    throw error;
  }

  return data;
};

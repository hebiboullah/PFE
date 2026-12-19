import { supabase } from '../supabaseClient';

const requireSupabase = () => {
  if (!supabase) {
    // eslint-disable-next-line no-console
    console.error('Supabase is not configured. Check REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY in react/frontend/.env and restart npm start.');
    return null;
  }

  return supabase;
};

export const INCIDENT_STATUS = {
  OUVERT: 'ouvert',
  EN_COURS: 'en_cours',
  RESOLU: 'resolu',
  FERME: 'ferme',
};

export const listIncidents = async () => {
  const client = requireSupabase();
  if (!client) return [];

  const { data, error } = await client
    .from('incidents')
    .select(
      'id, code_incident, category, priority, status, title, description, attachment_url, response_message, handled_by, resolved_at, created_at, updated_at, subscription_id, user_id, team_visit_status, client_confirmed_team_visit, client_team_arrived, client_team_confirmed_at, subscriptions(code_client, full_name, phone1, package, status)'
    )
    .order('created_at', { ascending: false });

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement incidents (Supabase):', error);
    throw error;
  }

  return data ?? [];
};

export const getIncidentById = async (id) => {
  const client = requireSupabase();
  if (!client) return null;

  const { data, error } = await client
    .from('incidents')
    .select(
      'id, code_incident, category, priority, status, title, description, attachment_url, response_message, handled_by, resolved_at, created_at, updated_at, subscription_id, user_id, team_visit_status, client_confirmed_team_visit, client_team_arrived, client_team_confirmed_at, subscriptions(code_client, full_name, phone1, phone2, email, package, status)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur chargement incident (Supabase):', error);
    throw error;
  }

  return data ?? null;
};

export const backofficeUpdateIncident = async ({ incidentId, status, responseMessage }) => {
  const client = requireSupabase();
  if (!client) throw new Error('Supabase is not configured');

  const { data, error } = await client.rpc('backoffice_update_incident', {
    p_incident_id: incidentId,
    p_status: status,
    p_response_message: responseMessage ?? null,
  });

  if (error) {
    // eslint-disable-next-line no-console
    console.error('Erreur RPC backoffice_update_incident:', error);
    throw error;
  }

  return data;
};

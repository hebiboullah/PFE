import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { backofficeUpdateIncident, getIncidentById, INCIDENT_STATUS } from '../services/incidentSupabaseService';

const IncidentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [incident, setIncident] = useState(null);

  const [status, setStatus] = useState(INCIDENT_STATUS.OUVERT);
  const [responseMessage, setResponseMessage] = useState('');

  const canSave = useMemo(() => {
    if (!incident) return false;
    return !saving;
  }, [incident, saving]);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getIncidentById(id);
      setIncident(data);
      if (data?.status) setStatus(data.status);
      setResponseMessage(data?.response_message ?? '');
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur chargement incident');
      setIncident(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const categoryLabel = (c) => {
    if (c === 'coupure') return 'Coupure';
    if (c === 'debit_faible') return 'Débit faible';
    if (c === 'latence') return 'Latence';
    if (c === 'panne_modem') return 'Panne modem';
    if (c === 'facturation') return 'Facturation';
    if (c === 'autre') return 'Autre';
    return c || '-';
  };

  const priorityLabel = (p) => {
    if (p === 'basse') return 'Basse';
    if (p === 'moyenne') return 'Moyenne';
    if (p === 'haute') return 'Haute';
    return p || '-';
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const teamVisitLabel = (value) => {
    if (value === 'planifie_24h') return 'Visite planifiée (24H)';
    if (value === 'confirme_arrivee') return 'Confirmée: équipe arrivée';
    if (value === 'confirme_non_arrivee') return 'Confirmée: équipe non arrivée';
    return value || '-';
  };

  const handleSave = async () => {
    if (!incident) return;

    try {
      setSaving(true);
      await backofficeUpdateIncident({
        incidentId: incident.id,
        status,
        responseMessage,
      });
      toast.success('Incident mis à jour');
      await load();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur mise à jour incident');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Incident</h1>
          <button
            onClick={() => navigate('/incidents')}
            className="text-primary-600 hover:text-primary-900 dark:text-primary-400"
          >
            Retour
          </button>
        </div>
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">Introuvable</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Détail incident</h1>
        <button
          onClick={() => navigate('/incidents')}
          className="text-primary-600 hover:text-primary-900 dark:text-primary-400"
        >
          Retour
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4">Informations</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gray-500">Référence</div>
              <div className="text-sm font-medium">{incident.code_incident || incident.id}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Statut</div>
              <div className="text-sm font-medium">{incident.status}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Catégorie</div>
              <div className="text-sm font-medium">{categoryLabel(incident.category)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Priorité</div>
              <div className="text-sm font-medium">{priorityLabel(incident.priority)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Client</div>
              <div className="text-sm font-medium">{incident.subscriptions?.full_name || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Code client</div>
              <div className="text-sm font-medium">{incident.subscriptions?.code_client || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Téléphone</div>
              <div className="text-sm font-medium">{incident.subscriptions?.phone1 || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Créé le</div>
              <div className="text-sm font-medium">{formatDateTime(incident.created_at)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Visite équipe</div>
              <div className="text-sm font-medium">{teamVisitLabel(incident.team_visit_status)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Confirmation client</div>
              <div className="text-sm font-medium">
                {incident.client_confirmed_team_visit ? 'Oui' : 'Non'}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Équipe arrivée (client)</div>
              <div className="text-sm font-medium">
                {incident.client_confirmed_team_visit ? (incident.client_team_arrived ? 'Oui' : 'Non') : '-'}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Confirmé le</div>
              <div className="text-sm font-medium">{formatDateTime(incident.client_team_confirmed_at)}</div>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="font-semibold">Description client</h3>
            <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {incident.description || '-'}
            </div>

            {incident.attachment_url ? (
              <div className="mt-3">
                Pièce jointe:{' '}
                <a
                  href={incident.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-600 hover:text-primary-900 dark:text-primary-400"
                >
                  Ouvrir
                </a>
              </div>
            ) : null}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Traitement</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Statut</label>
              <select
                className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                value={status}
                disabled={!canSave}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value={INCIDENT_STATUS.OUVERT}>ouvert</option>
                <option value={INCIDENT_STATUS.EN_COURS}>en_cours</option>
                <option value={INCIDENT_STATUS.RESOLU}>resolu</option>
                <option value={INCIDENT_STATUS.FERME}>ferme</option>
              </select>
            </div>

            <div>
              <label className="block text-sm mb-1">Réponse backoffice</label>
              <textarea
                className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                rows={6}
                value={responseMessage}
                disabled={!canSave}
                onChange={(e) => setResponseMessage(e.target.value)}
              />
            </div>

            <button
              onClick={handleSave}
              disabled={!canSave}
              className={`w-full px-4 py-2 rounded text-white ${!canSave ? 'bg-gray-400' : 'bg-primary-600 hover:bg-primary-700'}`}
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncidentDetails;

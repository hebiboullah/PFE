import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { rejectPayment, validatePayment } from '../services/installationRequestService';
import {
  getLatestPaymentForSpeedChange,
  getSpeedChangeRequestById,
  isSpeedChangePaidNow,
  updateSpeedChangeRequestStatus,
} from '../services/speedChangeRequestService';

const SpeedChangeRequestDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [request, setRequest] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [confirmPayment, setConfirmPayment] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const paymentLoadErrorShownRef = useRef(false);

  const requiresPayment = useMemo(() => isSpeedChangePaidNow(request), [request]);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getSpeedChangeRequestById(id);
      setRequest(data);

      if (isSpeedChangePaidNow(data)) {
        try {
          const p = await getLatestPaymentForSpeedChange(id);
          setLatestPayment(p);
        } catch (e) {
          if (!paymentLoadErrorShownRef.current) {
            paymentLoadErrorShownRef.current = true;
            toast.error('Erreur chargement paiement changement débit');
          }
        }
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur chargement détail changement débit');
      setRequest(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const canStart = () => {
    if (!request) return false;
    if (request.status !== 'en_attente') return false;
    if (!requiresPayment) return true;
    return latestPayment?.status === 'payee';
  };

  const handleUpdateStatus = async (status) => {
    if (!request) return;

    if (status === 'en_cours' && !canStart()) {
      toast.error('Paiement requis non validé');
      return;
    }

    try {
      setSaving(true);
      await updateSpeedChangeRequestStatus(request.id, status);
      toast.success(`Statut mis à jour: ${status}`);
      await load();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur mise à jour statut');
    } finally {
      setSaving(false);
    }
  };

  const handleValidatePayment = async () => {
    if (!latestPayment?.id) return;
    if (!confirmPayment) {
      toast.error('Veuillez cocher la confirmation avant de valider');
      return;
    }

    try {
      setSaving(true);
      await validatePayment(latestPayment.id);
      toast.success('Paiement validé');
      setConfirmPayment(false);
      setRejectReason('');
      await load();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur validation paiement');
    } finally {
      setSaving(false);
    }
  };

  const handleRejectPayment = async () => {
    if (!latestPayment?.id) return;
    if (!confirmPayment) {
      toast.error('Veuillez cocher la confirmation avant de rejeter');
      return;
    }

    try {
      setSaving(true);
      await rejectPayment(latestPayment.id, rejectReason);
      toast.success('Paiement rejeté');
      setConfirmPayment(false);
      setRejectReason('');
      await load();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur rejet paiement');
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

  if (!request) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Changement débit</h1>
          <button
            onClick={() => navigate('/speed-changes')}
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
        <h1 className="text-2xl font-bold">Détail changement débit</h1>
        <button
          onClick={() => navigate('/speed-changes')}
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
              <div className="text-sm font-medium">{request.code_request || request.id}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Statut</div>
              <div className="text-sm font-medium">{request.status}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Client</div>
              <div className="text-sm font-medium">{request.subscriptions?.full_name || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Abonnement</div>
              <div className="text-sm font-medium">{request.subscriptions?.code_client || '-'}</div>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="font-semibold">Changement demandé</h3>
            <div className="text-sm text-gray-600 dark:text-gray-300 mt-2">
              <div>{request.current_package} → {request.new_package}</div>
              <div>Type: {request.change_type}</div>
              <div>Pénalité: {request.penalty_fee ?? 0} MRU</div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Actions</h2>

          <div className="space-y-3">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              Paiement requis: <span className="font-medium">{requiresPayment ? 'Oui' : 'Non'}</span>
            </div>

            <div>
              <label className="block text-sm mb-1">Changer statut</label>
              <select
                className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                value={request.status || ''}
                disabled={saving}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!next || next === request.status) return;
                  handleUpdateStatus(next);
                }}
              >
                <option value="en_attente">en_attente</option>
                <option value="en_cours">en_cours</option>
                <option value="termine">termine</option>
                <option value="annule">annule</option>
              </select>
            </div>
          </div>

          {requiresPayment && (
            <div className="mt-6">
              <h3 className="font-semibold mb-2">Paiement</h3>

              {!latestPayment ? (
                <div className="text-sm text-gray-600 dark:text-gray-300">Aucun paiement soumis</div>
              ) : (
                <div className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
                  <div>Statut: <span className="font-medium">{latestPayment.status}</span></div>
                  <div>Montant: <span className="font-medium">{latestPayment.amount_mru} MRU</span></div>
                  <div>Méthode: <span className="font-medium">{latestPayment.method}</span></div>
                  <div>
                    Preuve:{' '}
                    <a
                      href={latestPayment.proof_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary-600 hover:text-primary-900 dark:text-primary-400"
                    >
                      Ouvrir
                    </a>
                  </div>

                  {latestPayment.status === 'en_attente_validation' && (
                    <>
                      <label className="flex items-center gap-2 text-sm mt-2">
                        <input
                          type="checkbox"
                          checked={confirmPayment}
                          onChange={(e) => setConfirmPayment(e.target.checked)}
                        />
                        Je confirme avoir vérifié la preuve
                      </label>

                      <div>
                        <label className="block text-sm mb-1">Motif rejet (optionnel)</label>
                        <input
                          type="text"
                          className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={handleValidatePayment}
                          disabled={saving || !confirmPayment}
                          className={`px-4 py-2 rounded text-white ${saving || !confirmPayment ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}
                        >
                          Valider
                        </button>
                        <button
                          onClick={handleRejectPayment}
                          disabled={saving || !confirmPayment}
                          className={`px-4 py-2 rounded text-white ${saving || !confirmPayment ? 'bg-gray-400' : 'bg-red-600 hover:bg-red-700'}`}
                        >
                          Rejeter
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpeedChangeRequestDetails;

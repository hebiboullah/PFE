import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { rejectPayment, validatePayment } from '../services/installationRequestService';
import {
  getServiceRequestById,
  getServiceRequestExpectedAmount,
  getLatestPaymentForServiceRequest,
  isServiceRequestPaidNow,
  SERVICE_REQUEST_STATUS,
  updateServiceRequestStatus,
} from '../services/serviceRequestService';

const ServiceRequestDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [request, setRequest] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [confirmPayment, setConfirmPayment] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const paymentLoadErrorShownRef = useRef(false);

  const requiresPayment = useMemo(() => isServiceRequestPaidNow(request), [request]);
  const expectedAmount = useMemo(() => getServiceRequestExpectedAmount(request), [request]);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getServiceRequestById(id);
      setRequest(data);

      if (requiresPayment) {
        try {
          const p = await getLatestPaymentForServiceRequest(id);
          setLatestPayment(p);
        } catch (e) {
          if (!paymentLoadErrorShownRef.current) {
            paymentLoadErrorShownRef.current = true;
            toast.error('Erreur chargement paiement service');
          }
        }
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur chargement détail service');
      setRequest(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const typeLabel = (t) => {
    if (t === 'achat_modem') return 'Achat modem';
    if (t === 'transfert_ligne') return 'Transfert ligne';
    if (t === 'ip_publique') return 'IP publique';
    if (t === 'voip') return 'VoIP';
    return t || '-';
  };

  const canStart = () => {
    if (!request) return false;
    if (request.status !== SERVICE_REQUEST_STATUS.EN_ATTENTE) return false;
    if (!requiresPayment) return true;
    return latestPayment?.status === 'payee';
  };

  const handleStart = async () => {
    if (!request) return;
    if (!canStart()) {
      toast.error('Paiement requis non validé');
      return;
    }

    try {
      setSaving(true);
      await updateServiceRequestStatus(request.id, SERVICE_REQUEST_STATUS.EN_COURS);
      toast.success('Statut mis à jour: en_cours');
      await load();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(e);
      toast.error('Erreur mise à jour statut');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (status) => {
    if (!request) return;

    if (status === SERVICE_REQUEST_STATUS.EN_COURS && !canStart()) {
      toast.error('Paiement requis non validé');
      return;
    }

    try {
      setSaving(true);
      await updateServiceRequestStatus(request.id, status);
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
          <h1 className="text-xl font-bold">Demande service</h1>
          <button
            onClick={() => navigate('/services')}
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
        <h1 className="text-2xl font-bold">Détail demande service</h1>
        <button
          onClick={() => navigate('/services')}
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
              <div className="text-xs text-gray-500">Type</div>
              <div className="text-sm font-medium">{typeLabel(request.request_type)}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Statut</div>
              <div className="text-sm font-medium">{request.status}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Abonnement</div>
              <div className="text-sm font-medium">{request.subscriptions?.code_client || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Client</div>
              <div className="text-sm font-medium">{request.subscriptions?.full_name || '-'}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Téléphone</div>
              <div className="text-sm font-medium">{request.subscriptions?.phone1 || '-'}</div>
            </div>
          </div>

          {request.request_type === 'transfert_ligne' && (
            <div className="mt-6">
              <h3 className="font-semibold">Transfert</h3>
              <div className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                <div>Nouvelle adresse: {request.new_address || '-'}</div>
                <div>GPS: {request.new_gps_coordinates || '-'}</div>
              </div>
            </div>
          )}

          {(request.request_type === 'ip_publique' || request.request_type === 'voip') && (
            <div className="mt-6">
              <h3 className="font-semibold">Détails service</h3>
              <div className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                <div>Frais mensuel: {request.monthly_fee ?? 0} MRU</div>
                {request.request_type === 'ip_publique' && <div>IP: {request.ip_address || '-'}</div>}
                {request.request_type === 'voip' && <div>Numéro: {request.voip_number || '-'}</div>}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Actions</h2>

          <div className="space-y-3">
            <div className="text-sm text-gray-600 dark:text-gray-300">
              Paiement requis: <span className="font-medium">{requiresPayment ? 'Oui' : 'Non'}</span>
              {requiresPayment && expectedAmount > 0 ? (
                <div className="mt-1">Montant attendu: <span className="font-medium">{expectedAmount} MRU</span></div>
              ) : null}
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

            {request.status === SERVICE_REQUEST_STATUS.EN_ATTENTE && (
              <button
                onClick={handleStart}
                disabled={saving || !canStart()}
                className={`w-full px-4 py-2 rounded text-white ${saving || !canStart() ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}
              >
                Démarrer (en_cours)
              </button>
            )}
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

export default ServiceRequestDetails;

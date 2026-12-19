import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import {
  getInstallationRequestById,
  getLatestPaymentForSubscription,
  getOntDeviceById,
  listAvailableOntDevices,
  markSubscriptionEquipeEnRoute,
  rejectPayment,
  retryAssignment,
  updateInstallationRequestStatus,
  validatePayment,
} from '../services/installationRequestService';
import { getApproveTargetStatus, getPackageMeta, getStatusMeta, SUBSCRIPTION_STATUS, SUBSCRIPTION_STATUS_ORDER } from '../constants/subscriptions';

const DemandeDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [demande, setDemande] = useState(null);
  const [loading, setLoading] = useState(true);
  const [availableOnts, setAvailableOnts] = useState([]);
  const [ontDevice, setOntDevice] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [paymentActionLoading, setPaymentActionLoading] = useState(false);
  const hasShownPaymentLoadErrorRef = useRef(false);
  const [paymentProofChecked, setPaymentProofChecked] = useState(false);
  const [otForm, setOtForm] = useState({
    constitution_zone: '',
    constitution_sub: '',
    constitution_port: '',
    ont_device_id: '',
  });

  const refreshDemande = useCallback(async () => {
    if (!id) return;
    const data = await getInstallationRequestById(id);
    setDemande(data);

    try {
      const pay = await getLatestPaymentForSubscription(id);
      setLatestPayment(pay);
      setPaymentProofChecked(false);
    } catch (e) {
      console.error('Erreur chargement paiement:', e);
      setLatestPayment(null);

      if (!hasShownPaymentLoadErrorRef.current) {
        hasShownPaymentLoadErrorRef.current = true;
        toast.error('Erreur lors du chargement des paiements (vérifier migration 019 + droits)');
      }
    }

    if (data?.ont_device_id) {
      try {
        const ont = await getOntDeviceById(data.ont_device_id);
        setOntDevice(ont);
      } catch (_) {
        setOntDevice(null);
      }
    } else {
      setOntDevice(null);
    }

    setOtForm((prev) => ({
      ...prev,
      constitution_zone: data?.constitution_zone ?? prev.constitution_zone,
      constitution_sub: data?.constitution_sub ?? prev.constitution_sub,
      constitution_port: data?.constitution_port ?? prev.constitution_port,
      ont_device_id: data?.ont_device_id ?? prev.ont_device_id,
    }));
  }, [id]);

  const getPaymentStatusLabel = (s) => {
    if (!s) return '-';
    if (s === 'en_attente_validation') return 'En attente de validation';
    if (s === 'payee') return 'Payée';
    if (s === 'rejetee') return 'Rejetée';
    return s;
  };

  const getPaymentStatusBadgeClass = (s) => {
    if (s === 'payee') return 'bg-green-100 text-green-800';
    if (s === 'rejetee') return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const handleValidatePayment = async () => {
    if (!latestPayment?.id) {
      toast.error('Aucun paiement à valider');
      return;
    }

    try {
      setPaymentActionLoading(true);
      await validatePayment(latestPayment.id);
      await refreshDemande();
      toast.success('Paiement validé');
    } catch (error) {
      console.error('Erreur validation paiement:', error);
      toast.error('Erreur lors de la validation du paiement');
    } finally {
      setPaymentActionLoading(false);
    }
  };

  const handleRejectPayment = async () => {
    if (!latestPayment?.id) {
      toast.error('Aucun paiement à rejeter');
      return;
    }

    const reason = window.prompt('Motif de rejet (optionnel):');

    try {
      setPaymentActionLoading(true);
      await rejectPayment(latestPayment.id, reason);
      await refreshDemande();
      toast.success('Paiement rejeté');
    } catch (error) {
      console.error('Erreur rejet paiement:', error);
      toast.error('Erreur lors du rejet du paiement');
    } finally {
      setPaymentActionLoading(false);
    }
  };

  const refreshAvailableOnts = useCallback(async () => {
    try {
      const onts = await listAvailableOntDevices();
      setAvailableOnts(onts);
    } catch (error) {
      console.error('Erreur chargement ONT disponibles:', error);
      setAvailableOnts([]);
    }
  }, []);

  useEffect(() => {
    const fetchDemande = async () => {
      if (!id) return;
      try {
        setLoading(true);
        await refreshDemande();
        await refreshAvailableOnts();
      } catch (error) {
        console.error('Erreur lors du chargement de la demande:', error);
        toast.error('Erreur lors du chargement de la demande');
        navigate('/demandes'); // Redirect if the request is not found
      } finally {
        setLoading(false);
      }
    };

    fetchDemande();
  }, [id, navigate, refreshAvailableOnts, refreshDemande]);

  const formatOtDate = (dateString) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${dd}/${mm}/${yy}`;
  };

  const buildDisString = () => {
    const zone = (demande?.constitution_zone ?? otForm.constitution_zone ?? '').trim();
    const sub = (demande?.constitution_sub ?? otForm.constitution_sub ?? '').trim();
    const port = demande?.constitution_port ?? otForm.constitution_port;
    if (!zone || !sub || port === '' || port == null) return '-';
    return `${zone}${sub}-${String(port)}`;
  };

  const buildOtLines = () => {
    const otNumber = demande?.code_client || demande?.id || '-';
    const otRecu = formatOtDate(demande?.created_at);
    const clientId = demande?.nni || '-';
    const fullName = demande?.full_name || '-';
    const gsm = demande?.phone1 || '-';
    const address = demande?.address || '-';
    const city = '-';
    const portNumber = demande?.assigned_port_number != null ? String(demande.assigned_port_number) : '-';
    const pkg = demande?.package || '-';
    const ontSerial = ontDevice?.serial || '-';
    const dis = buildDisString();

    return [
      'OT Réseau :   Création première ligne',
      `No ${otNumber}                             OT recu le ${otRecu}.`,
      '____________________________________________________________________________',
      '',
      `Client :      ${clientId}    ${fullName}`,
      `Contact : GSM ${gsm}`,
      '',
      'Type de Ligne.....Mixte',
      '____________________________________________________________________________',
      '',
      `Utilisateur :     MR     ${fullName}`,
      `                ${gsm}`,
      '',
      `Adresse d'installation: ${address}`,
      `                     ${city}`,
      '',
      `Ligne ....:  Fibre GPON                 ${portNumber}`,
      `Nature abonnement :  ${pkg}`,
      'Parution annuaire :  Alphabétique',
      '',
      'SERVICES SUPPLEMENTAIRES :',
      '',
      '                Articles prévus sur devis',
      '        -----------------------------------------------------',
      '               Installation gratuite              1',
      '        -----------------------------------------------------',
      '____________________________________________________________________________',
      '',
      'CONSTITUTION',
      `ONT ${ontSerial}`,
      `DIS ${dis}`,
    ];
  };

  const handlePrintOt = () => {
    const lines = buildOtLines();
    const html = `<!doctype html><html><head><meta charset="utf-8" />
      <title>OT</title>
      <style>
        body{margin:24px;font-family:Courier,monospace;}
        pre{font-size:12px;line-height:1.35;white-space:pre-wrap;}
      </style>
    </head><body><pre>${lines.map((l) => l.replace(/</g, '&lt;')).join('\n')}</pre>
    <script>window.onload=function(){window.print();}</script>
    </body></html>`;
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (!w) {
      toast.error('Popup bloqué: autorisez les popups pour imprimer');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  const handleDownloadOtPdf = () => {
    const lines = buildOtLines();
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    doc.setFont('courier', 'normal');
    doc.setFontSize(11);

    const marginLeft = 40;
    let y = 50;
    const lineHeight = 14;
    const pageHeight = doc.internal.pageSize.getHeight();

    lines.forEach((line) => {
      if (y > pageHeight - 50) {
        doc.addPage();
        y = 50;
        doc.setFont('courier', 'normal');
        doc.setFontSize(11);
      }
      doc.text(line, marginLeft, y);
      y += lineHeight;
    });

    const fileId = demande?.code_client || demande?.id || 'ot';
    doc.save(`OT_${fileId}.pdf`);
  };

  const handleUpdateStatus = async (status) => {
    try {
      await updateInstallationRequestStatus(id, { status });
      setDemande(prevDemande => ({ ...prevDemande, status }));
      toast.success(`Statut mis à jour: ${status}`);
    } catch (error) {
      console.error('Erreur lors de la mise à jour du statut:', error);
      toast.error('Erreur lors de la mise à jour du statut');
    }
  };

  const handleStatusDropdownChange = (nextStatus) => {
    if (!nextStatus || nextStatus === demande?.status) return;
    if (nextStatus === SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE) {
      toast.info('Pour passer à Équipe en route, veuillez remplir la constitution + ONT puis cliquer sur “Passer à Équipe en route”.');
      return;
    }
    handleUpdateStatus(nextStatus);
  };

  const handleRetryAssignment = async () => {
    if (!id) return;
    try {
      await retryAssignment(id, 350);
      await refreshDemande();
      toast.success('Attribution relancée');
    } catch (error) {
      console.error('Erreur lors du réessai attribution:', error);
      toast.error('Erreur lors du réessai attribution');
    }
  };

  const handleEquipeEnRouteWithOt = async () => {
    if (!id) return;
    const zone = (otForm.constitution_zone || '').trim();
    const sub = (otForm.constitution_sub || '').trim();
    const port = otForm.constitution_port;
    const ontId = otForm.ont_device_id;

    if (!zone || !sub || port === '' || port == null || !ontId) {
      toast.error('Veuillez remplir Zone, Sub, Port et choisir un ONT');
      return;
    }

    const portInt = Number(port);
    if (!Number.isFinite(portInt) || portInt <= 0) {
      toast.error('Port invalide');
      return;
    }

    try {
      await markSubscriptionEquipeEnRoute(id, {
        constitution_zone: zone,
        constitution_sub: sub,
        constitution_port: portInt,
        ont_device_id: ontId,
      });
      toast.success('Demande passée à Équipe en route');
      await refreshDemande();
      await refreshAvailableOnts();
    } catch (error) {
      console.error('Erreur passage équipe en route:', error);
      toast.error(error?.message || 'Erreur passage équipe en route');
    }
  };

  // Formater la date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // Afficher le statut avec le bon style
  const renderStatus = (status) => {
    const meta = getStatusMeta(status);
    return <span className={meta.badgeClass}>{meta.label}</span>;
  };

  return (
    <div>
      <div className="flex items-center mb-6">
        <button
          onClick={() => navigate('/demandes')}
          className="mr-4 text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 flex items-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          {t('common.back')}
        </button>
        <h1 className="text-2xl font-bold">{t('demandes.details')}</h1>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      ) : demande ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Informations générales */}
          <div className="card lg:col-span-2">
            <h2 className="text-lg font-semibold mb-4">{t('demandes.details')}</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.reference')}</p>
                <p className="mt-1 text-sm text-gray-900 dark:text-white font-semibold">{demande.code_client || demande.id}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.status')}</p>
                <div className="mt-1">{renderStatus(demande.status)}</div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Attribution</p>
                <p className="mt-1 text-sm text-gray-900 dark:text-white">
                  {demande.assigned_port_number != null
                    ? `Port ${demande.assigned_port_number}${demande.assigned_distance_m != null ? ` • ${Math.round(demande.assigned_distance_m)}m` : ''}`
                    : 'Non attribuée'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.type')}</p>
                <p className="mt-1 text-sm text-gray-900 dark:text-white">
                  {(() => {
                    const pkg = getPackageMeta(demande.package);
                    if (!demande.package) return (demande.type || '-');
                    if (pkg.speedLabel === '-') return demande.package;
                    return `${pkg.label} • ${pkg.speedLabel} • ${pkg.monthlyPrice} MRU/mois`;
                  })()}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.date')}</p>
                <p className="mt-1 text-sm text-gray-900 dark:text-white">{formatDate(demande.created_at)}</p>
              </div>
            </div>
            
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mb-6">
              <h3 className="text-md font-semibold mb-2">{t('demandes.client')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('users.fullName')}</p>
                  <p className="mt-1 text-sm text-gray-900 dark:text-white">{demande.full_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('users.phone')}</p>
                  <p className="mt-1 text-sm text-gray-900 dark:text-white">{demande.phone1 || '-'}</p>
                </div>
              </div>
            </div>
            
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mb-6">
              <h3 className="text-md font-semibold mb-2">{t('demandes.address')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.address')}</p>
                  <p className="mt-1 text-sm text-gray-900 dark:text-white">{demande.address || '-'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('demandes.coordinates')}</p>
                  <p className="mt-1 text-sm text-gray-900 dark:text-white">{demande.gps_latitude != null && demande.gps_longitude != null ? (
                    <a className="text-primary-600 hover:underline dark:text-primary-400" href={`https://www.openstreetmap.org/?mlat=${demande.gps_latitude}&mlon=${demande.gps_longitude}#map=18/${demande.gps_latitude}/${demande.gps_longitude}`} target="_blank" rel="noreferrer">
                      {Number(demande.gps_latitude).toFixed(6)}, {Number(demande.gps_longitude).toFixed(6)} — voir sur la carte
                    </a>
                  ) : '-'}</p>
                </div>
              </div>
            </div>
            
          </div>
          
          {/* Actions et documents */}
          <div className="lg:col-span-1 space-y-6">
            <div className="card">
              <h2 className="text-lg font-semibold mb-4">{t('common.actions')}</h2>

              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-sm mb-1">{t('demandes.status')}</label>
                  <select
                    className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    value={demande.status || ''}
                    onChange={(e) => {
                      handleStatusDropdownChange(e.target.value);
                    }}
                  >
                    {SUBSCRIPTION_STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>{getStatusMeta(s).label}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleRetryAssignment}
                  disabled={demande.assigned_port_id != null}
                  className={`w-full font-medium py-2 px-4 rounded ${
                    demande.assigned_port_id != null
                      ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  Réessayer attribution
                </button>

                <button
                  onClick={handlePrintOt}
                  className="w-full bg-gray-800 hover:bg-gray-900 text-white font-medium py-2 px-4 rounded"
                >
                  Imprimer OT
                </button>

                <button
                  onClick={handleDownloadOtPdf}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded"
                >
                  Télécharger OT (PDF)
                </button>
              </div>

              <div className="mb-6 p-3 border border-gray-200 dark:border-gray-700 rounded">
                <h3 className="text-sm font-semibold mb-3">Paiement</h3>

                {latestPayment ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">Montant</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">{latestPayment.amount_mru ?? 0} MRU</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">Méthode</span>
                      <span className="text-sm text-gray-900 dark:text-white">{latestPayment.method || '-'}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 dark:text-gray-300">Statut</span>
                      <span className={`text-xs font-semibold px-2 py-1 rounded ${getPaymentStatusBadgeClass(latestPayment.status)}`}>
                        {getPaymentStatusLabel(latestPayment.status)}
                      </span>
                    </div>

                    {latestPayment.proof_url ? (
                      <a
                        href={latestPayment.proof_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-sm text-blue-600 hover:text-blue-800"
                      >
                        Voir preuve
                      </a>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">Aucune preuve fournie</p>
                    )}

                    {latestPayment.status === 'rejetee' && latestPayment.rejection_reason ? (
                      <p className="text-sm text-red-700 dark:text-red-300">Motif: {latestPayment.rejection_reason}</p>
                    ) : null}

                    {latestPayment.status === 'en_attente_validation' ? (
                      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 pt-1">
                        <input
                          type="checkbox"
                          checked={paymentProofChecked}
                          onChange={(e) => setPaymentProofChecked(e.target.checked)}
                        />
                        J'ai vérifié la preuve de paiement
                      </label>
                    ) : null}

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        onClick={handleValidatePayment}
                        disabled={paymentActionLoading || latestPayment.status !== 'en_attente_validation' || !paymentProofChecked}
                        className={`w-full font-medium py-2 px-3 rounded ${
                          paymentActionLoading || latestPayment.status !== 'en_attente_validation' || !paymentProofChecked
                            ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        }`}
                      >
                        Valider
                      </button>
                      <button
                        onClick={handleRejectPayment}
                        disabled={paymentActionLoading || latestPayment.status !== 'en_attente_validation' || !paymentProofChecked}
                        className={`w-full font-medium py-2 px-3 rounded ${
                          paymentActionLoading || latestPayment.status !== 'en_attente_validation' || !paymentProofChecked
                            ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        Rejeter
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Aucun paiement reçu pour le moment.</p>
                )}
              </div>

              {demande.status === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT && (
                <div className="mb-6 p-3 border border-gray-200 dark:border-gray-700 rounded">
                  <h3 className="text-sm font-semibold mb-3">Préparation OT (CONSTITUTION)</h3>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-sm mb-1">Code zone</label>
                      <input
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={otForm.constitution_zone}
                        onChange={(e) => setOtForm((p) => ({ ...p, constitution_zone: e.target.value }))}
                        placeholder="ex: KD1Z01"
                      />
                    </div>

                    <div>
                      <label className="block text-sm mb-1">Sub</label>
                      <input
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={otForm.constitution_sub}
                        onChange={(e) => setOtForm((p) => ({ ...p, constitution_sub: e.target.value }))}
                        placeholder="ex: 3911/2"
                      />
                    </div>

                    <div>
                      <label className="block text-sm mb-1">Port</label>
                      <input
                        type="number"
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={otForm.constitution_port}
                        onChange={(e) => setOtForm((p) => ({ ...p, constitution_port: e.target.value }))}
                        placeholder="ex: 4"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Le “-” est ajouté automatiquement dans DIS.</p>
                    </div>

                    <div>
                      <label className="block text-sm mb-1">ONT (numéro de série)</label>
                      <select
                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={otForm.ont_device_id || ''}
                        onChange={(e) => setOtForm((p) => ({ ...p, ont_device_id: e.target.value }))}
                      >
                        <option value="">Choisir un ONT disponible</option>
                        {availableOnts.map((o) => (
                          <option key={o.id} value={o.id}>{o.serial}</option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={handleEquipeEnRouteWithOt}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded"
                    >
                      Passer à Équipe en route
                    </button>
                  </div>
                </div>
              )}
              
              {(demande.status === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT || demande.status === SUBSCRIPTION_STATUS.EQUIPE_EN_ROUTE) ? (
                <div className="space-y-3">
                  {(() => {
                    const nextStatus = getApproveTargetStatus(demande.status);
                    if (!nextStatus) return null;
                    const label = demande.status === SUBSCRIPTION_STATUS.EN_COURS_DE_TRAITEMENT
                      ? (t('demandes.approve') || 'Valider')
                      : 'Activer';
                    return (
                      <button
                        onClick={() => handleUpdateStatus(nextStatus)}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded"
                      >
                        {label}
                      </button>
                    );
                  })()}
                  <button
                    onClick={() => handleUpdateStatus('inactive')}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded"
                  >
                    {t('demandes.reject')}
                  </button>
                </div>
              ) : (
                <p className="text-center text-gray-500 dark:text-gray-400">
                  {t('demandes.statusUpdated')}
                </p>
              )}
              
              <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
                <button
                  onClick={() => navigate('/demandes')}
                  className="w-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-medium py-2 px-4 rounded"
                >
                  {t('common.back')}
                </button>
              </div>
            </div>
            
            <div className="card">
              <h2 className="text-lg font-semibold mb-4">{t('demandes.documents')}</h2>
              
              <div className="space-y-3">
                <div className="flex items-center p-3 border border-gray-200 dark:border-gray-700 rounded-md">
                  <div className="mr-3 bg-blue-100 dark:bg-blue-900 p-2 rounded">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600 dark:text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      Pièce d'identité
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      PDF • 1.2 MB
                    </p>
                  </div>
                  <button className="ml-2 text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
                
                <div className="flex items-center p-3 border border-gray-200 dark:border-gray-700 rounded-md">
                  <div className="mr-3 bg-green-100 dark:bg-green-900 p-2 rounded">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-600 dark:text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      Justificatif de domicile
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      PDF • 0.8 MB
                    </p>
                  </div>
                  <button className="ml-2 text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                {t('common.error')} - {t('demandes.notFound')}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DemandeDetails;

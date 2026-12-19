import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowDownTrayIcon, EyeIcon } from '@heroicons/react/24/outline';
import { REPORTS, periodStart } from '../services/backofficeService';
import { Card, EmptyState, PageHeader, Select, Spinner, Table, Td, Th } from '../components/ui';
import { formatDate, pick } from '../utils/format';
import { tr } from '../i18n/tr';

const PERIODS = [
  ['1', 'Mois en cours'],
  ['3', '3 derniers mois'],
  ['6', '6 derniers mois'],
  ['12', '12 derniers mois'],
  ['120', 'Tout'],
];

const isDateColumn = (key) => /(_at|date_[a-z]+)$/.test(key) || key.startsWith('date_');

const toRows = (report, data) =>
  data.map((item) =>
    report.columns.map(([key]) => {
      const v = pick(item, key);
      if (v == null) return '';
      return isDateColumn(key) ? formatDate(v) : v;
    })
  );

const fileName = (report, months, ext) =>
  `rapport_${report.label.toLowerCase()}_${months === '120' ? 'complet' : `${months}mois`}_${new Date().toISOString().slice(0, 10)}.${ext}`;

const Rapports = () => {
  const [type, setType] = useState('abonnements');
  const [months, setMonths] = useState('1');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const report = REPORTS[type];

  const load = async () => {
    setLoading(true);
    try {
      // Mois en cours = depuis le 1er du mois ; sinon N mois glissants.
      const data = await report.fetch(periodStart(Number(months) - 1));
      setPreview({ type, months, data });
      return data;
    } catch (e) {
      toast.error(e.message || 'Chargement impossible');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const current = preview && preview.type === type && preview.months === months ? preview.data : null;
  const ensureData = async () => current ?? (await load());

  const exportXlsx = async () => {
    const data = await ensureData();
    if (!data) return;
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet([report.columns.map(([, l]) => l), ...toRows(report, data)]);
    ws['!cols'] = report.columns.map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, report.label);
    XLSX.writeFile(wb, fileName(report, months, 'xlsx'));
  };

  const exportCsv = async () => {
    const data = await ensureData();
    if (!data) return;
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [report.columns.map(([, l]) => l), ...toRows(report, data)].map((r) => r.map(esc).join(';'));
    const blob = new Blob([`﻿${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName(report, months, 'csv');
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportPdf = async () => {
    const data = await ensureData();
    if (!data) return;
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text(`Moov Mauritel — FTTH — Rapport ${report.label}`, 14, 16);
    doc.setFontSize(10);
    doc.text(`${PERIODS.find(([v]) => v === months)?.[1]} · ${data.length} ligne(s) · généré le ${formatDate(new Date(), true)}`, 14, 23);
    autoTable(doc, {
      startY: 28,
      head: [report.columns.map(([, l]) => l)],
      body: toRows(report, data),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [0, 91, 170] },
    });
    doc.save(fileName(report, months, 'pdf'));
  };

  return (
    <div>
      <PageHeader title={tr("Rapports")} subtitle={tr("Exportez les données du backoffice pour une période donnée.")} />

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Select label={tr("Données")} value={type} onChange={setType} options={Object.entries(REPORTS).map(([k, r]) => [k, r.label])} />
          <Select label={tr("Période")} value={months} onChange={setMonths} options={PERIODS} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary inline-flex items-center gap-1" onClick={load} disabled={loading}>
              <EyeIcon className="h-4 w-4" /> {tr("Aperçu")}
            </button>
            <button type="button" className="btn-primary inline-flex items-center gap-1" onClick={exportXlsx} disabled={loading}>
              <ArrowDownTrayIcon className="h-4 w-4" /> {tr("Excel")}
            </button>
            <button type="button" className="btn-secondary" onClick={exportCsv} disabled={loading}>{tr("CSV")}</button>
            <button type="button" className="btn-secondary" onClick={exportPdf} disabled={loading}>{tr("PDF")}</button>
          </div>
        </div>
      </Card>

      {loading && <Spinner />}
      {!loading && current && (
        <Card title={`${report.label} — ${current.length} ligne(s)`} padded={false}>
          {current.length === 0 ? (
            <EmptyState text={tr("Aucune donnée sur cette période.")} />
          ) : (
            <Table head={report.columns.map(([k, l]) => <Th key={k}>{l}</Th>)}>
              {toRows(report, current.slice(0, 50)).map((row, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <tr key={i}>{row.map((cell, j) => <Td key={report.columns[j][0]}>{String(cell) || '-'}</Td>)}</tr>
              ))}
            </Table>
          )}
          {current.length > 50 && <p className="px-5 py-3 text-xs text-gray-500">{tr("Aperçu limité aux 50 premières lignes — l'export contient tout.")}</p>}
        </Card>
      )}
    </div>
  );
};

export default Rapports;

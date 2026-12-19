import { formatDate, pick } from './format';

/**
 * Exporte des lignes en CSV (séparateur « ; », encodage UTF-8 avec BOM pour
 * qu'Excel affiche correctement les accents et l'arabe).
 * @param {string} name nom du fichier sans extension
 * @param {Array<[string, string, ((row) => any)?]>} columns [clé, libellé, formateur?]
 * @param {object[]} rows
 */
export const toCsv = (columns, rows) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = columns.map(([, label]) => esc(label)).join(';');
  const lines = rows.map((row) =>
    columns
      .map(([key, , fmt]) => {
        const value = fmt ? fmt(row) : pick(row, key);
        if (value == null) return esc('');
        if (/(_at|^date_)/.test(key) && !fmt) return esc(formatDate(value, true));
        return esc(value);
      })
      .join(';')
  );
  return `\uFEFF${[header, ...lines].join('\r\n')}`;
};

export const exportCsv = (name, columns, rows) => {
  const blob = new Blob([toCsv(columns, rows)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

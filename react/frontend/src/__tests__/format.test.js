import { formatMRU, formatDate, pick, lastMonths, monthKey, statusMeta, PAYMENT_STATUS } from '../utils/format';

describe('utils/format', () => {
  test('formatMRU formate les montants en ouguiyas', () => {
    expect(formatMRU(1500).replace(/\s/g, ' ')).toBe('1 500 MRU');
    expect(formatMRU(null)).toBe('0 MRU');
  });

  test('formatDate gère les valeurs vides et invalides', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate('pas une date')).toBe('-');
    expect(formatDate('2026-11-24T10:00:00Z')).toBe('24/11/2026');
  });

  test('pick lit une valeur imbriquée', () => {
    expect(pick({ subscriptions: { full_name: 'Ahmed' } }, 'subscriptions.full_name')).toBe('Ahmed');
    expect(pick({ subscriptions: null }, 'subscriptions.full_name')).toBeNull();
  });

  test('lastMonths renvoie N mois consécutifs se terminant par le mois courant', () => {
    const months = lastMonths(6);
    expect(months).toHaveLength(6);
    expect(months[5].key).toBe(monthKey(new Date().toISOString()));
  });

  test('statusMeta retombe sur une valeur neutre', () => {
    expect(statusMeta(PAYMENT_STATUS, 'payee').label).toBe('Validé');
    expect(statusMeta(PAYMENT_STATUS, 'inconnu')).toEqual({ label: 'inconnu', tone: 'neutral' });
  });
});

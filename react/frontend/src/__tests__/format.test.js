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

describe('export CSV et traduction', () => {
  const { toCsv } = require('../utils/exportCsv');
  test('toCsv échappe les guillemets et ajoute le BOM', () => {
    const csv = toCsv([['a', 'Nom'], ['b', 'Montant', (r) => r.b * 2]], [{ a: 'Ahmed "Moov"', b: 5 }]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Nom";"Montant"');
    expect(csv).toContain('"Ahmed ""Moov""";"10"');
  });

  test('tr renvoie le français par défaut et l’arabe quand la langue est ar', async () => {
    const i18n = require('../i18n/i18n').default;
    const { tr } = require('../i18n/tr');
    await i18n.changeLanguage('fr');
    expect(tr('Paiements')).toBe('Paiements');
    await i18n.changeLanguage('ar');
    expect(tr('Paiements')).toBe('المدفوعات');
    expect(tr('Texte inconnu')).toBe('Texte inconnu');
    expect(document.documentElement.dir).toBe('rtl');
    await i18n.changeLanguage('fr');
  });
});

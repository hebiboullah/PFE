import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Factures from '../pages/Factures';
import * as api from '../services/backofficeService';

jest.mock('../services/backofficeService', () => ({
  listFactures: jest.fn(),
  markFacturePaid: jest.fn(),
  cancelFacture: jest.fn(),
}));
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const factures = [
  { id: 'f1', code_facture: 'FAC-1', facture_type: 'installation', status: 'en_attente', montant_base: 1000, montant_total: 1000, date_emission: '2026-11-01', subscriptions: { full_name: 'Ahmed Salem', code_client: '30010001' } },
  { id: 'f2', code_facture: 'FAC-2', facture_type: 'mensuel', status: 'payee', montant_base: 2500, montant_total: 2500, date_emission: '2026-10-01', subscriptions: { full_name: 'Mariem Brahim', code_client: '30010002' } },
];

describe('page Factures', () => {
  beforeEach(() => {
    api.listFactures.mockResolvedValue(factures);
    api.markFacturePaid.mockResolvedValue(true);
  });

  test('affiche les factures et filtre par recherche', async () => {
    render(<Factures />);
    expect(await screen.findByText('FAC-1')).toBeInTheDocument();
    expect(screen.getByText('FAC-2')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/N° facture/), { target: { value: 'mariem' } });
    expect(screen.queryByText('FAC-1')).not.toBeInTheDocument();
    expect(screen.getByText('FAC-2')).toBeInTheDocument();
  });

  test('marque une facture en attente comme payée', async () => {
    render(<Factures />);
    fireEvent.click((await screen.findAllByText('Détails'))[0]);
    fireEvent.click(screen.getByRole('button', { name: /Marquer payée/ }));
    await waitFor(() => expect(api.markFacturePaid).toHaveBeenCalledWith('f1'));
    await waitFor(() => expect(api.listFactures).toHaveBeenCalledTimes(2));
  });
});

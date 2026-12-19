import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Badge, Modal, StatCard } from '../components/ui';

describe('composants UI', () => {
  test('Badge affiche son libellé', () => {
    render(<Badge tone="success">Payée</Badge>);
    expect(screen.getByText('Payée')).toBeInTheDocument();
  });

  test('StatCard affiche la valeur et l’indication', () => {
    render(<StatCard label="Abonnés actifs" value={36} hint="48 au total" />);
    expect(screen.getByText('36')).toBeInTheDocument();
    expect(screen.getByText('48 au total')).toBeInTheDocument();
  });

  test('Modal se ferme avec Échap', () => {
    const onClose = jest.fn();
    render(<Modal open title="Test" onClose={onClose}>contenu</Modal>);
    expect(screen.getByRole('dialog', { name: 'Test' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  test('Modal fermée ne rend rien', () => {
    render(<Modal open={false} title="Caché" onClose={() => {}}>x</Modal>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

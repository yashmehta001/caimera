import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsernameModal } from '../../src/components/ui/UsernameModal';

const mockOnConfirm = jest.fn();

function renderModal() {
  return render(<UsernameModal onConfirm={mockOnConfirm} />);
}

describe('UsernameModal', () => {
  beforeEach(() => { mockOnConfirm.mockReset(); });

  test('renders nickname input and Join Game button', () => {
    renderModal();
    expect(screen.getByPlaceholderText(/MathWizard/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Join Game/i })).toBeInTheDocument();
  });

  test('Join Game button is disabled when input is empty', () => {
    renderModal();
    expect(screen.getByRole('button', { name: /Join Game/i })).toBeDisabled();
  });

  test('Join Game button becomes enabled after typing', async () => {
    renderModal();
    await userEvent.type(screen.getByRole('textbox'), 'Alice');
    expect(screen.getByRole('button', { name: /Join Game/i })).not.toBeDisabled();
  });

  test('calls onConfirm with trimmed username on button click', async () => {
    renderModal();
    await userEvent.type(screen.getByRole('textbox'), '  Alice  ');
    await userEvent.click(screen.getByRole('button', { name: /Join Game/i }));
    expect(mockOnConfirm).toHaveBeenCalledWith('Alice');
  });

  test('calls onConfirm on Enter key press', async () => {
    renderModal();
    await userEvent.type(screen.getByRole('textbox'), 'Bob{Enter}');
    expect(mockOnConfirm).toHaveBeenCalledWith('Bob');
  });

  test('does not call onConfirm when input is only whitespace', async () => {
    renderModal();
    await userEvent.type(screen.getByRole('textbox'), '   ');
    await userEvent.click(screen.getByRole('button', { name: /Join Game/i }));
    expect(mockOnConfirm).not.toHaveBeenCalled();
  });

  test('truncates username to 30 characters', async () => {
    renderModal();
    const longName = 'A'.repeat(35);
    await userEvent.type(screen.getByRole('textbox'), longName);
    await userEvent.click(screen.getByRole('button', { name: /Join Game/i }));
    // maxLength=30 on the input + slice(0,30) in handleSubmit
    expect(mockOnConfirm).toHaveBeenCalledWith('A'.repeat(30));
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnswerInput } from '../../src/components/game/AnswerInput';

const mockOnSubmit = jest.fn();

function renderInput(questionId = 'q-1') {
  return render(
    <AnswerInput questionId={questionId} onSubmit={mockOnSubmit} disabled={false} />,
  );
}

describe('AnswerInput', () => {
  beforeEach(() => {
    mockOnSubmit.mockReset();
  });

  test('renders input and submit button', () => {
    renderInput();
    expect(screen.getByRole('spinbutton')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
  });

  test('calls onSubmit with the entered integer value', async () => {
    renderInput();
    const input = screen.getByRole('spinbutton');
    await userEvent.type(input, '42');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(mockOnSubmit).toHaveBeenCalledWith(42);
  });

  test('enters optimistic "submitted" state after submit', async () => {
    renderInput();
    const input = screen.getByRole('spinbutton');
    await userEvent.type(input, '42');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));

    expect(screen.getByRole('button', { name: /submitted/i })).toBeDisabled();
    expect(input).toBeDisabled();
  });

  test('prevents double submit', async () => {
    renderInput();
    const input = screen.getByRole('spinbutton');
    await userEvent.type(input, '42');
    const btn = screen.getByRole('button', { name: /submit/i });
    await userEvent.click(btn);
    await userEvent.click(btn); // second click should be ignored
    expect(mockOnSubmit).toHaveBeenCalledTimes(1);
  });

  test('resets state when questionId changes (new question)', async () => {
    const { rerender } = renderInput('q-1');
    const input = screen.getByRole('spinbutton');
    await userEvent.type(input, '42');
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));

    // New question arrives
    rerender(<AnswerInput questionId="q-2" onSubmit={mockOnSubmit} disabled={false} />);

    expect(screen.getByRole('spinbutton')).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /submit/i })).not.toBeDisabled();
  });

  test('does not submit when input is empty', async () => {
    renderInput();
    await userEvent.click(screen.getByRole('button', { name: /submit/i }));
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  test('is fully disabled when disabled prop is true', () => {
    render(<AnswerInput questionId="q-1" onSubmit={mockOnSubmit} disabled={true} />);
    expect(screen.getByRole('spinbutton')).toBeDisabled();
    expect(screen.getByRole('button', { name: /submit/i })).toBeDisabled();
  });
});

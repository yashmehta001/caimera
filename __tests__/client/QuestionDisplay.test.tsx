import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { QuestionDisplay } from '../../src/components/game/QuestionDisplay';
import { ClientQuestion } from '../../src/types/shared';

function makeQuestion(overrides: Partial<ClientQuestion> = {}): ClientQuestion {
  return {
    id: 'q-1',
    display: '3 + 4 = ?',
    difficulty: 'easy',
    issuedAt: Date.now(),
    ...overrides,
  };
}

describe('QuestionDisplay', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  test('renders the question display string', () => {
    render(<QuestionDisplay question={makeQuestion({ display: '12 × 5 = ?' })} />);
    expect(screen.getByText('12 × 5 = ?')).toBeInTheDocument();
  });

  test('shows the difficulty badge', () => {
    render(<QuestionDisplay question={makeQuestion({ difficulty: 'hard' })} />);
    expect(screen.getByText('hard')).toBeInTheDocument();
  });

  test.each<[ClientQuestion['difficulty']]>([['easy'], ['medium'], ['hard']])(
    'renders difficulty badge for "%s"',
    (difficulty) => {
      render(<QuestionDisplay question={makeQuestion({ difficulty })} />);
      expect(screen.getByText(difficulty)).toBeInTheDocument();
    },
  );

  test('shows 0s elapsed on initial render', () => {
    render(<QuestionDisplay question={makeQuestion({ issuedAt: Date.now() })} />);
    expect(screen.getByText(/0s elapsed/)).toBeInTheDocument();
  });

  test('updates elapsed time after 3 seconds', () => {
    render(<QuestionDisplay question={makeQuestion({ issuedAt: Date.now() })} />);

    act(() => { jest.advanceTimersByTime(3000); });

    expect(screen.getByText(/3s elapsed/)).toBeInTheDocument();
  });

  test('resets elapsed to 0 when a new question arrives', () => {
    const q1 = makeQuestion({ id: 'q-1', issuedAt: Date.now() });
    const { rerender } = render(<QuestionDisplay question={q1} />);

    act(() => { jest.advanceTimersByTime(4000); });
    expect(screen.getByText(/4s elapsed/)).toBeInTheDocument();

    act(() => {
      const q2 = makeQuestion({ id: 'q-2', issuedAt: Date.now() });
      rerender(<QuestionDisplay question={q2} />);
    });

    expect(screen.getByText(/0s elapsed/)).toBeInTheDocument();
  });
});

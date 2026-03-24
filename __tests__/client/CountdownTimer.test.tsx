import React from 'react';
import { render, screen } from '@testing-library/react';
import { CountdownTimer } from '../../src/components/game/CountdownTimer';

describe('CountdownTimer', () => {
  test('rounds up to the next whole second (Math.ceil)', () => {
    render(<CountdownTimer startsIn={4001} />);
    expect(screen.getByText('5s')).toBeInTheDocument();
  });

  test('shows exact seconds when on a boundary', () => {
    render(<CountdownTimer startsIn={3000} />);
    expect(screen.getByText('3s')).toBeInTheDocument();
  });

  test('shows 1s when 1ms remains', () => {
    render(<CountdownTimer startsIn={1} />);
    expect(screen.getByText('1s')).toBeInTheDocument();
  });

  test('shows 0s when 0ms remains', () => {
    render(<CountdownTimer startsIn={0} />);
    expect(screen.getByText('0s')).toBeInTheDocument();
  });

  test('progress bar is at 100% when full time remains (default 5000ms)', () => {
    const { container } = render(<CountdownTimer startsIn={5000} />);
    const bar = container.querySelector('div > div > div > div') as HTMLElement;
    expect(bar.style.width).toBe('100%');
  });

  test('progress bar is at 50% when half the time remains', () => {
    const { container } = render(<CountdownTimer startsIn={2500} totalMs={5000} />);
    const bar = container.querySelector('div > div > div > div') as HTMLElement;
    expect(bar.style.width).toBe('50%');
  });

  test('progress bar clamps to 0% when startsIn is negative', () => {
    const { container } = render(<CountdownTimer startsIn={-500} />);
    const bar = container.querySelector('div > div > div > div') as HTMLElement;
    expect(bar.style.width).toBe('0%');
  });

  test('respects custom totalMs for progress calculation', () => {
    // 3000ms remaining out of 6000ms total → 50%
    const { container } = render(<CountdownTimer startsIn={3000} totalMs={6000} />);
    const bar = container.querySelector('div > div > div > div') as HTMLElement;
    expect(bar.style.width).toBe('50%');
  });
});

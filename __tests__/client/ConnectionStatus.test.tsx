import React from 'react';
import { render, screen } from '@testing-library/react';
import { ConnectionStatus } from '../../src/components/ui/ConnectionStatus';
import { ConnectionState } from '../../src/hooks/useSocket';

describe('ConnectionStatus', () => {
  test.each<[ConnectionState, string]>([
    ['connected', 'Connected'],
    ['connecting', 'Reconnecting...'],
    ['disconnected', 'Disconnected'],
  ])('renders label "%s" for state "%s"', (state, label) => {
    render(<ConnectionStatus state={state} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  test('only one label is shown at a time', () => {
    render(<ConnectionStatus state="connected" />);
    expect(screen.queryByText('Reconnecting...')).not.toBeInTheDocument();
    expect(screen.queryByText('Disconnected')).not.toBeInTheDocument();
  });
});

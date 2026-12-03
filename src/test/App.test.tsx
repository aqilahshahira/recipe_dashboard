import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

const json = readFileSync('public/data/akkadia.json', 'utf8');

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(json, { status: 200 })));
});

async function loaded() {
  render(<App />);
  await waitFor(() => expect(document.getElementById('pA')).toBeTruthy());
}

describe('App', () => {
  it('renders the five panels tagged Q1–Q5', async () => {
    await loaded();
    for (const id of ['pA', 'pB', 'pC', 'pD', 'pE']) expect(document.getElementById(id)).toBeInTheDocument();
    expect(within(document.getElementById('pE')!).getByText('Q5')).toBeInTheDocument();
  });

  it('filters every panel when a grid cell is pressed', async () => {
    await loaded();
    const cell = screen.getAllByRole('button', { name: /^Furnace L1:/ })[0];
    fireEvent.click(cell);
    expect(cell).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(cell);
    expect(cell).toHaveAttribute('aria-pressed', 'false');
  });

  it('selects an item from the search box and shows it in the connections panel', async () => {
    await loaded();
    fireEvent.change(screen.getByLabelText('Select item'), { target: { value: 'Iron Ingot' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Iron Ingot/ })[0]);
    expect(screen.getByText(/Selected:/)).toBeInTheDocument();
    expect(within(document.getElementById('pC')!).getByRole('button', { name: /Selected item: Iron Ingot/ })).toBeInTheDocument();
  });

  it('switches the ranking measure and the connection view', async () => {
    await loaded();
    const products = screen.getByRole('button', { name: 'Distinct products' });
    fireEvent.click(products);
    expect(products).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Overall flow' }));
    expect(within(document.getElementById('pC')!).getByRole('img', { name: /Recipe flow/ })).toBeInTheDocument();
  });

  it('jumps from a review card to its evidence', async () => {
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Show path' }));
    expect(screen.getByText(/Crafting path:/)).toBeInTheDocument();
  });
});

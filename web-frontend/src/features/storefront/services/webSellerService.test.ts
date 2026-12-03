import { afterEach, describe, expect, it, vi } from 'vitest';
import { personService } from '../../persons/services/personService';
import type { Person } from '../../persons/types/person.types';
import { NO_WEB_SELLER_MESSAGE, pickWebSeller, webSellerService } from './webSellerService';

vi.mock('../../persons/services/personService', () => ({ personService: { getByRole: vi.fn() } }));

const person = (id: string, role: Person['role'], status = true) => ({ id, role, status }) as Person;

afterEach(() => vi.clearAllMocks());

describe('pickWebSeller', () => {
  it('chooses the active account with the lowest id', () => {
    const vendors = [person('PER010', 'VEND'), person('PER002', 'VEND', false), person('PER003', 'VEND')];

    expect(pickWebSeller(vendors, 'VEND')?.id).toBe('PER003');
  });

  it('ignores accounts of another role', () => {
    expect(pickWebSeller([person('PER001', 'ADMIN')], 'VEND')).toBeUndefined();
  });
});

describe('webSellerService.findSellerId', () => {
  it('asks the backend for the vendors and returns the first active one', async () => {
    vi.mocked(personService.getByRole).mockResolvedValue([person('PER003', 'VEND'), person('PER002', 'VEND')]);

    await expect(webSellerService.findSellerId()).resolves.toBe('PER002');
    expect(personService.getByRole).toHaveBeenCalledTimes(1);
    expect(personService.getByRole).toHaveBeenCalledWith('VEND');
  });

  it('falls back to an active administrator when no vendor is active', async () => {
    vi.mocked(personService.getByRole)
      .mockResolvedValueOnce([person('PER002', 'VEND', false)])
      .mockResolvedValueOnce([person('PER001', 'ADMIN')]);

    await expect(webSellerService.findSellerId()).resolves.toBe('PER001');
    expect(personService.getByRole).toHaveBeenLastCalledWith('ADMIN');
  });

  it('explains that the order cannot be registered when there is no active seller', async () => {
    vi.mocked(personService.getByRole).mockResolvedValue([]);

    await expect(webSellerService.findSellerId()).rejects.toThrow(NO_WEB_SELLER_MESSAGE);
  });
});

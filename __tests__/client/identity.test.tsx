import {
  getStoredUserId,
  getStoredUsername,
  saveIdentity,
  clearIdentity,
  getOrCreateUserId,
} from '../../src/lib/identity';

const FIXED_UUID = 'aaaabbbb-cccc-dddd-eeee-ffffffffffff';

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(
    FIXED_UUID as ReturnType<typeof crypto.randomUUID>,
  );
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('getStoredUserId()', () => {
  test('returns null when nothing is stored', () => {
    expect(getStoredUserId()).toBeNull();
  });

  test('returns stored userId', () => {
    localStorage.setItem('caimera_user_id', 'u-123');
    expect(getStoredUserId()).toBe('u-123');
  });
});

describe('getStoredUsername()', () => {
  test('returns null when nothing is stored', () => {
    expect(getStoredUsername()).toBeNull();
  });

  test('returns stored username', () => {
    localStorage.setItem('caimera_nickname', 'Alice');
    expect(getStoredUsername()).toBe('Alice');
  });
});

describe('saveIdentity()', () => {
  test('persists both userId and username to localStorage', () => {
    saveIdentity('u-42', 'Bob');
    expect(localStorage.getItem('caimera_user_id')).toBe('u-42');
    expect(localStorage.getItem('caimera_nickname')).toBe('Bob');
  });
});

describe('clearIdentity()', () => {
  test('removes both keys from localStorage', () => {
    saveIdentity('u-42', 'Bob');
    clearIdentity();
    expect(localStorage.getItem('caimera_user_id')).toBeNull();
    expect(localStorage.getItem('caimera_nickname')).toBeNull();
  });
});

describe('getOrCreateUserId()', () => {
  test('generates and stores a new UUID when none exists', () => {
    const id = getOrCreateUserId();
    expect(id).toBe(FIXED_UUID);
    expect(localStorage.getItem('caimera_user_id')).toBe(FIXED_UUID);
  });

  test('returns the existing UUID without generating a new one', () => {
    localStorage.setItem('caimera_user_id', 'existing-id');
    const id = getOrCreateUserId();
    expect(id).toBe('existing-id');
    expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
});

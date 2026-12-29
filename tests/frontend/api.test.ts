
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { fetchMock, redirectMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  redirectMock: vi.fn(),
}));

import { api } from '../../frontend/src/api';

describe('Frontend API error handling', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    redirectMock.mockReset();

    vi.stubGlobal('window', {
      location: {
        set href(value: string) {
          redirectMock(value);
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects instructor requests to login when the session expires', async () => {
    fetchMock.mockResolvedValue({
      status: 401,
      json: async () => ({ success: false, error: 'Not authenticated' }),
    });

    await expect(api.getStudents()).rejects.toThrow('Your session has expired');
    expect(redirectMock).toHaveBeenCalledWith('/login');
  });

  it('does not redirect when login fails', async () => {
    fetchMock.mockResolvedValue({
      status: 401,
      json: async () => ({ success: false, error: 'Invalid credentials' }),
    });

    await expect(
      api.login('wrong-user', 'wrong-password'),
    ).rejects.toThrow('Invalid credentials');

    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('does not redirect when the authentication check returns 401', async () => {
    fetchMock.mockResolvedValue({
      status: 401,
      json: async () => ({ success: false, error: 'Not authenticated' }),
    });

    await expect(api.me()).rejects.toThrow('Not authenticated');
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('does not redirect when a public exam request returns 401', async () => {
    fetchMock.mockResolvedValue({
      status: 401,
      json: async () => ({ success: false, error: 'Exam unavailable' }),
    });

    await expect(api.getExamPublic('test-token')).rejects.toThrow('Exam unavailable');
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('shows a readable message when the network request fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(api.getStudents()).rejects.toThrow(
      'Unable to connect to the server. Please check your internet connection and try again.',
    );

    expect(redirectMock).not.toHaveBeenCalled();
  });
});

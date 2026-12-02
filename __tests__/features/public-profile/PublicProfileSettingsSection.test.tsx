import React from 'react';
import { Share } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/api/errors';
import { PublicProfileSettingsSection } from '@/features/public-profile/components/PublicProfileSettingsSection';
import type { PublicProfileSettings } from '@/features/public-profile/types';

const mockMutate = jest.fn();
const mockRefetch = jest.fn();
let mockSettings: PublicProfileSettings | undefined;

jest.mock('@/features/public-profile/usePublicProfileSettings', () => ({
  usePublicProfileSettings: () => ({ data: mockSettings, isLoading: false, refetch: mockRefetch }),
  useUpdatePublicProfileSettings: () => ({ mutate: mockMutate, isPending: false }),
}));

jest.mock('@/config/app-web-url', () => ({
  getAppWebBaseUrl: () => 'https://moviecaveapp.com',
}));

const off: PublicProfileSettings = { enabled: false, handle: null, shelves: [], accountIsPrivate: false };

describe('PublicProfileSettingsSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSettings = off;
  });

  it('is off by default: switch is off and nothing can be published yet', () => {
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);

    expect(screen.getByTestId('public-profile-switch').props.value).toBe(false);
    expect(screen.queryByTestId('public-profile-handle')).toBeNull();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('turning it on only opens the form; nothing is sent until Publish', () => {
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);

    fireEvent(screen.getByTestId('public-profile-switch'), 'valueChange', true);

    expect(screen.getByTestId('public-profile-handle').props.value).toBe('ayse_demir');
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('publishes the chosen handle and shelves', () => {
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);
    fireEvent(screen.getByTestId('public-profile-switch'), 'valueChange', true);
    fireEvent.changeText(screen.getByTestId('public-profile-handle'), 'Ayse_D');
    fireEvent.press(screen.getByTestId('public-profile-shelf-watched'));
    fireEvent.press(screen.getByTestId('public-profile-publish'));

    expect(mockMutate).toHaveBeenCalledWith(
      { enabled: true, handle: 'ayse_d', shelves: ['liked', 'watched'] },
      expect.any(Object),
    );
  });

  it('does not call the API for an invalid handle', () => {
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);
    fireEvent(screen.getByTestId('public-profile-switch'), 'valueChange', true);
    fireEvent.changeText(screen.getByTestId('public-profile-handle'), 'a b');
    fireEvent.press(screen.getByTestId('public-profile-publish'));

    expect(mockMutate).not.toHaveBeenCalled();
    expect(screen.getByText('Use 3-30 letters, numbers or underscores.')).toBeTruthy();
  });

  it('shows the taken message on a conflict', async () => {
    mockMutate.mockImplementation((_request, options) => {
      options.onError(new ApiError({ kind: 'conflict', status: 409 }));
    });
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);
    fireEvent(screen.getByTestId('public-profile-switch'), 'valueChange', true);
    fireEvent.press(screen.getByTestId('public-profile-publish'));

    await waitFor(() => expect(screen.getByText('That link name is taken. Try another.')).toBeTruthy());
  });

  it('turning it off sends enabled=false right away', () => {
    mockSettings = { enabled: true, handle: 'ayse_d', shelves: ['liked'], accountIsPrivate: false };
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);

    fireEvent(screen.getByTestId('public-profile-switch'), 'valueChange', false);

    expect(mockMutate).toHaveBeenCalledWith(
      { enabled: false, handle: 'ayse_d', shelves: ['liked'] },
      expect.any(Object),
    );
  });

  it('is locked while the account is private', () => {
    render(<PublicProfileSettingsSection isPrivate displayName="Ayşe Demir" />);

    const toggle = screen.getByTestId('public-profile-switch');
    expect(toggle.props.value).toBe(false);
    expect(toggle.props.disabled).toBe(true);
    expect(screen.getByText('Your profile is private, so it cannot have a public page. Make it public first.')).toBeTruthy();
  });

  it('shares the public link once the page is live', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    mockSettings = { enabled: true, handle: 'ayse_d', shelves: ['liked'], accountIsPrivate: false };
    render(<PublicProfileSettingsSection isPrivate={false} displayName="Ayşe Demir" />);

    fireEvent.press(screen.getByTestId('public-profile-share'));

    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(share.mock.calls[0]?.[0]?.message).toContain('https://moviecaveapp.com/u/ayse_d');
  });
});

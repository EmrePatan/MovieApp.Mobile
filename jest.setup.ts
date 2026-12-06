jest.mock('@/auth/social-auth-service', () => ({
  requestSocialIdentityToken: jest.fn(),
  SocialAuthCancelledError: class SocialAuthCancelledError extends Error {},
  SocialAuthConfigurationError: class SocialAuthConfigurationError extends Error {},
}));

jest.mock('expo-apple-authentication', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');

  return {
    isAvailableAsync: jest.fn().mockResolvedValue(true),
    signInAsync: jest.fn(),
    AppleAuthenticationButton: ({
      onPress,
    }: {
      onPress: () => void;
    }) =>
      React.createElement(
        Pressable,
        { accessibilityRole: 'button', accessibilityLabel: 'Continue with Apple', onPress },
        React.createElement(Text, null, 'Continue with Apple'),
      ),
    AppleAuthenticationButtonType: { CONTINUE: 0 },
    AppleAuthenticationButtonStyle: { WHITE: 0 },
    AppleAuthenticationScope: {
      FULL_NAME: 0,
      EMAIL: 1,
    },
  };
});

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
  },
  isCancelledResponse: jest.fn(() => false),
  isErrorWithCode: jest.fn(() => false),
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'en', regionCode: 'US' }]),
  getCalendars: jest.fn(() => [{ timeZone: 'Europe/Istanbul' }]),
}));

jest.mock('@/features/locale/hooks/useLocalePreference', () => ({
  useLocalePreference: jest.fn(() => ({
    language: 'en',
    source: 'fallback',
    isHydrated: true,
    setLanguage: jest.fn(),
    resetToDeviceDefault: jest.fn(),
  })),
}));

jest.mock('@/features/app-config/hooks/useAppConfig', () => ({
  useAppConfig: jest.fn(() => ({
    isStartupResolved: true,
    blocking: 'none',
    evaluation: {
      blocking: 'none',
      updatePrompt: 'none',
      storeUrl: 'https://apps.apple.com/app/id6814454427',
    },
    config: {
      maintenance: { enabled: false },
      versions: {
        ios: {
          minimumBuild: 9,
          latestBuild: 9,
          storeUrl: 'https://apps.apple.com/app/id6814454427',
        },
        android: {
          minimumBuild: 2,
          latestBuild: 2,
          storeUrl: 'https://play.google.com/store/apps/details?id=com.movieapp.mobile',
        },
      },
      features: {
        aiRecommendations: true,
        reviewTranslation: true,
      },
    },
    refreshConfig: jest.fn(),
    isRefreshing: false,
    suppressOptionalUpdateForSession: jest.fn(),
    optionalUpdateSessionSuppressed: false,
  })),
}));

beforeAll(async () => {
  const { ensureI18nInitialized } = require('@/i18n') as typeof import('@/i18n');
  await ensureI18nInitialized('en');
});

jest.mock('expo-linking', () => ({
  getInitialURL: jest.fn().mockResolvedValue(null),
  getLinkingURL: jest.fn().mockReturnValue(null),
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  parse: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ replace: jest.fn() })),
  useNavigation: jest.fn(() => ({ setOptions: jest.fn() })),
  useFocusEffect: jest.fn((callback: () => void | (() => void)) => {
    callback();
    return undefined;
  }),
  useSegments: jest.fn(() => []),
  Redirect: 'Redirect',
  Stack: 'Stack',
  Tabs: 'Tabs',
  Link: 'Link',
}));

jest.mock('@/features/follows/services/push-device-service', () => ({
  ensurePushDeviceRegisteredAsync: jest.fn().mockResolvedValue('unavailable'),
  unregisterKnownPushDeviceAsync: jest.fn().mockResolvedValue(undefined),
  forgetKnownPushDeviceAsync: jest.fn().mockResolvedValue(undefined),
  resetPushPermissionRequestState: jest.fn(),
  getLastRegisteredExpoPushToken: jest.fn().mockReturnValue(null),
}));

jest.mock('react', () => {
  const actual = jest.requireActual<typeof import('react')>('react');
  const runHookImmediately = (callback: () => void | (() => void)) => {
    callback();
    return undefined;
  };

  return {
    ...actual,
    useEffect: jest.fn(runHookImmediately),
    useLayoutEffect: jest.fn(runHookImmediately),
  };
});

export {};

jest.mock('expo-blur', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { BlurView: (props: object) => React.createElement(View, props) };
});

jest.mock('expo-glass-effect', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    GlassView: (props: object) => React.createElement(View, props),
    GlassContainer: (props: object) => React.createElement(View, props),
    isGlassEffectAPIAvailable: () => false,
    isLiquidGlassAvailable: () => false,
  };
});

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('@/features/auth/useAuthFonts', () => ({
  useAuthFonts: () => ({ fontsLoaded: true, fontError: null }),
}));

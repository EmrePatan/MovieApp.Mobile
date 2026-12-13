import { Platform } from 'react-native';
import { getAppleWebClientId, getGoogleSocialAuthConfig } from './social-auth-config';

export function shouldShowGoogleSocialAuthButton(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/** Web uses Google's rendered button and needs the web OAuth client id baked into the build. */
export function shouldShowGoogleWebAuthButton(): boolean {
  return Platform.OS === 'web' && Boolean(getGoogleSocialAuthConfig().webClientId);
}

export function shouldShowAppleSocialAuthButton(): boolean {
  // Show on all iOS builds; availability is validated when the user taps the button.
  // Android must never show an empty Apple slot. Web needs the Services ID baked into the build.
  return Platform.OS === 'ios' || (Platform.OS === 'web' && Boolean(getAppleWebClientId()));
}

// Sign in with Apple JS for the web build. Native iOS uses expo-apple-authentication instead.

const APPLE_JS_URL =
  'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';

interface AppleSignInResponse {
  authorization?: { id_token?: string };
}

interface AppleIdAuth {
  init: (config: {
    clientId: string;
    scope: string;
    redirectURI: string;
    usePopup: boolean;
  }) => void;
  signIn: () => Promise<AppleSignInResponse>;
}

declare global {
  interface Window {
    AppleID?: { auth?: AppleIdAuth };
  }
}

let scriptPromise: Promise<AppleIdAuth> | null = null;

function loadAppleJs(): Promise<AppleIdAuth> {
  if (typeof document === 'undefined') {
    return Promise.reject(new Error('Sign in with Apple needs a browser.'));
  }

  scriptPromise ??= new Promise<AppleIdAuth>((resolve, reject) => {
    const existing = window.AppleID?.auth;
    if (existing) {
      resolve(existing);
      return;
    }

    const script = document.createElement('script');
    script.src = APPLE_JS_URL;
    script.async = true;
    script.onload = () => {
      const api = window.AppleID?.auth;
      if (api) {
        resolve(api);
      } else {
        reject(new Error('Sign in with Apple did not load.'));
      }
    };
    script.onerror = () => reject(new Error('Sign in with Apple could not be loaded.'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Allow a retry after a network failure.
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

/** True when Apple closed or the member dismissed the popup. */
export function isAppleWebCancel(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('error' in error)) {
    return false;
  }
  const code = (error as { error?: string }).error;
  return code === 'popup_closed_by_user' || code === 'user_cancelled_authorize';
}

/** Opens Apple's popup and resolves with the identity token. `clientId` is the Services ID. */
export async function requestAppleWebIdentityToken(clientId: string): Promise<string> {
  const auth = await loadAppleJs();

  auth.init({
    clientId,
    scope: 'name email',
    // Must be one of the Return URLs registered for the Services ID.
    redirectURI: window.location.origin,
    usePopup: true,
  });

  const response = await auth.signIn();
  const idToken = response.authorization?.id_token;
  if (!idToken) {
    throw new Error('Apple did not return an identity token.');
  }

  return idToken;
}

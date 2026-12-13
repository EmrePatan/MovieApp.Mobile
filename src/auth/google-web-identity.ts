// Google Identity Services for the web build. Native builds use the
// @react-native-google-signin module instead (see social-auth-service.ts).

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    use_fedcm_for_prompt?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

let scriptPromise: Promise<GoogleAccountsId> | null = null;

export function loadGoogleIdentityServices(): Promise<GoogleAccountsId> {
  if (typeof document === 'undefined') {
    return Promise.reject(new Error('Google Identity Services needs a browser.'));
  }

  scriptPromise ??= new Promise<GoogleAccountsId>((resolve, reject) => {
    const existing = window.google?.accounts?.id;
    if (existing) {
      resolve(existing);
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      if (api) {
        resolve(api);
      } else {
        reject(new Error('Google Identity Services did not load.'));
      }
    };
    script.onerror = () => reject(new Error('Google Identity Services could not be loaded.'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Allow a retry after a network failure.
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

export interface RenderGoogleButtonOptions {
  clientId: string;
  width: number;
  onCredential: (idToken: string) => void;
}

/** Renders Google's own sign-in button into `container`. The callback gets the ID token. */
export async function renderGoogleSignInButton(
  container: HTMLElement,
  { clientId, width, onCredential }: RenderGoogleButtonOptions,
): Promise<void> {
  const api = await loadGoogleIdentityServices();

  api.initialize({
    client_id: clientId,
    ux_mode: 'popup',
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential);
      }
    },
  });

  container.replaceChildren();
  api.renderButton(container, {
    type: 'standard',
    theme: 'filled_black',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
    logo_alignment: 'left',
    width,
  });
}

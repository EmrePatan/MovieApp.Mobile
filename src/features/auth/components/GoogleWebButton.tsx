import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { renderGoogleSignInButton } from '@/auth/google-web-identity';
import { getGoogleSocialAuthConfig } from '@/auth/social-auth-config';

// Google only accepts button widths between 200 and 400.
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

interface GoogleWebButtonProps {
  onIdToken: (idToken: string) => void;
  onLoadError: () => void;
}

/** Google's own rendered button; web only. On react-native-web a View ref is a div. */
export function GoogleWebButton({ onIdToken, onLoadError }: GoogleWebButtonProps) {
  const hostRef = useRef<View>(null);
  const [width, setWidth] = useState(0);
  const onIdTokenRef = useRef(onIdToken);
  const onLoadErrorRef = useRef(onLoadError);

  useEffect(() => {
    onIdTokenRef.current = onIdToken;
    onLoadErrorRef.current = onLoadError;
  }, [onIdToken, onLoadError]);

  useEffect(() => {
    const clientId = getGoogleSocialAuthConfig().webClientId;
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!clientId || !host || width <= 0) {
      return;
    }

    renderGoogleSignInButton(host, {
      clientId,
      width: Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width))),
      onCredential: (idToken) => onIdTokenRef.current(idToken),
    }).catch(() => onLoadErrorRef.current());
  }, [width]);

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  };

  return <View ref={hostRef} onLayout={handleLayout} style={styles.host} />;
}

const styles = StyleSheet.create({
  host: {
    minHeight: 44,
    width: '100%',
    alignItems: 'center',
  },
});

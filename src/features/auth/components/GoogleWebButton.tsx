import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { renderGoogleSignInButton } from '@/auth/google-web-identity';
import { getGoogleSocialAuthConfig } from '@/auth/social-auth-config';

// Google's own button is 200-400px wide and 40px tall, and its look cannot be restyled.
const GIS_MAX_WIDTH = 400;
const GIS_MIN_WIDTH = 200;
const GIS_HEIGHT = 40;

interface GoogleWebButtonProps {
  /** What the member sees: our own button look, matching the Apple button. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onIdToken: (idToken: string) => void;
  onLoadError: () => void;
}

/**
 * Google only returns an ID token through its own rendered button. So the visible button is ours
 * (children) and Google's button sits on top of it, invisible and stretched to the same size,
 * so a click lands on Google's iframe. On react-native-web a View ref is a div.
 */
export function GoogleWebButton({ children, style, onIdToken, onLoadError }: GoogleWebButtonProps) {
  const hostRef = useRef<View>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onIdTokenRef = useRef(onIdToken);
  const onLoadErrorRef = useRef(onLoadError);

  useEffect(() => {
    onIdTokenRef.current = onIdToken;
    onLoadErrorRef.current = onLoadError;
  }, [onIdToken, onLoadError]);

  const gisWidth = Math.min(GIS_MAX_WIDTH, Math.max(GIS_MIN_WIDTH, Math.round(size.width)));

  useEffect(() => {
    const clientId = getGoogleSocialAuthConfig().webClientId;
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!clientId || !host || size.width <= 0) {
      return;
    }

    renderGoogleSignInButton(host, {
      clientId,
      width: gisWidth,
      onCredential: (idToken) => onIdTokenRef.current(idToken),
    }).catch(() => onLoadErrorRef.current());
  }, [gisWidth, size.width]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const scaleX = size.width > 0 ? size.width / gisWidth : 1;
  const scaleY = size.height > 0 ? size.height / GIS_HEIGHT : 1;

  return (
    <View style={style} onLayout={handleLayout}>
      {children}
      <View
        ref={hostRef}
        style={[
          styles.overlay,
          { width: gisWidth, height: GIS_HEIGHT, transform: [{ scaleX }, { scaleY }] },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    opacity: 0.01,
    overflow: 'hidden',
    transformOrigin: 'top left',
  },
});

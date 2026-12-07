import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { extractInviteCodeFromReferrer } from './invite-code';
import { savePendingInvite } from './pending-invite-store';

const READ_KEY = 'invite-codes.referrer-read.v1';

/**
 * Android only. After an install from a store button on an invite page, Google Play hands the app the
 * referrer string once. The code in it becomes a pending invite; nothing is joined until the person
 * confirms on the join screen. iOS has no such value, so iOS relies on typing the code.
 * Returns the code that was found, if any.
 */
export async function captureInstallReferrerInvite(): Promise<string | null> {
  if (Platform.OS !== 'android') {
    return null;
  }

  try {
    if (await AsyncStorage.getItem(READ_KEY)) {
      return null;
    }

    // Loaded lazily so a build without the native module (an older binary) just skips this.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Application = require('expo-application') as typeof import('expo-application');
    const referrer = await Application.getInstallReferrerAsync();
    await AsyncStorage.setItem(READ_KEY, '1');

    const code = extractInviteCodeFromReferrer(referrer);
    if (code) {
      await savePendingInvite(code, 'install_referrer');
    }

    return code;
  } catch {
    // Service unavailable or not a Play install: try again next launch.
    return null;
  }
}

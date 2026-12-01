import { getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
];

const isFileProtocol =
  typeof window !== 'undefined' && window.location?.protocol === 'file:';

let authInstance: Auth | null = null;
let providerInstance: GoogleAuthProvider | null = null;

function getSafeAuth(): { auth: Auth; provider: GoogleAuthProvider } | null {
  if (isFileProtocol) return null;
  if (authInstance && providerInstance) {
    return { auth: authInstance, provider: providerInstance };
  }
  try {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    providerInstance = new GoogleAuthProvider();
    for (const scope of SCOPES) {
      providerInstance.addScope(scope);
    }
    return { auth: authInstance, provider: providerInstance };
  } catch {
    return null;
  }
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  const ctx = getSafeAuth();
  if (!ctx) {
    cachedAccessToken = null;
    onAuthFailure?.();
    return () => {};
  }

  return onAuthStateChanged(ctx.auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  const ctx = getSafeAuth();
  if (!ctx) {
    throw new Error(
      'Google Drive nécessite un hébergement web avec Internet. En mode fichier HTML local, utilisez le bouton ZimaOS pour exporter/importer vos sauvegardes (.json).'
    );
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(ctx.auth, ctx.provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Impossible de récupérer le jeton Google Drive.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const getCurrentUser = (): User | null => {
  return authInstance?.currentUser ?? null;
};

export const logoutGoogle = async (): Promise<void> => {
  if (authInstance) {
    await authInstance.signOut();
  }
  cachedAccessToken = null;
};

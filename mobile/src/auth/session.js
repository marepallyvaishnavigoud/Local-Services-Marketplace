import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { authApi } from '../api/services';
import { clearToken, readToken, writeToken } from '../api/client';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // During SSR pre-render on web, window is undefined.
    // Resolve immediately so the pre-rendered HTML matches the initial
    // client state and hydration succeeds without a blank page.
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      const token = await readToken().catch(() => null);
      if (!token) { if (active) setLoading(false); return; }
      try { const result = await authApi.me(); if (active) setUser(result.user); }
      catch { await clearToken().catch(() => {}); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async signIn(credentials) {
      const result = await authApi.login(credentials);
      await writeToken(result.token);
      setUser(result.user);
      return result.user;
    },
    async signUp(input) {
      await authApi.register(input);
      const result = await authApi.login({ email: input.email, password: input.password });
      await writeToken(result.token);
      setUser(result.user);
      return result.user;
    },
    async signOut() {
      await clearToken().catch(() => {});
      setUser(null);
    },
  }), [user, loading]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

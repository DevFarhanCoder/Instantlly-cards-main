import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { AppState } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL ||
  'http://localhost:8080';

interface CreditsContextType {
  credits: number;
  creditsExpiryDate: string | null;
  daysRemaining: number | null;
  expired: boolean;
  loading: boolean;
  refreshCredits: () => Promise<void>;
}

const CreditsContext = createContext<CreditsContextType>({
  credits: 0,
  creditsExpiryDate: null,
  daysRemaining: null,
  expired: false,
  loading: true,
  refreshCredits: () => Promise.resolve(),
});

export function CreditsProvider({ children }: { children: ReactNode }) {
  const [credits, setCredits] = useState(0);
  const [creditsExpiryDate, setCreditsExpiryDate] = useState<string | null>(null);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchBalance = async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken');
      if (!token) { setLoading(false); return; }

      const res = await fetch(`${API_URL}/api/credits/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { setLoading(false); return; }

      const data = await res.json();
      setCredits(data.credits ?? 0);
      setCreditsExpiryDate(data.creditsExpiryDate ?? null);
      setDaysRemaining(data.daysRemaining ?? null);
      setExpired(data.expired ?? false);
    } catch {
      // silent — keep previous value
    } finally {
      setLoading(false);
    }
  };

  const refreshCredits = () => fetchBalance();

  // Refresh once a minute and whenever the app comes back to the foreground.
  useEffect(() => {
    fetchBalance();
    const interval = setInterval(fetchBalance, 60000);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchBalance();
    });
    return () => {
      clearInterval(interval);
      appState.remove();
    };
  }, []);

  const value = useMemo(
    () => ({ credits, creditsExpiryDate, daysRemaining, expired, loading, refreshCredits }),
    [credits, creditsExpiryDate, daysRemaining, expired, loading],
  );

  return (
    <CreditsContext.Provider value={value}>
      {children}
    </CreditsContext.Provider>
  );
}

export const useCredits = () => useContext(CreditsContext);

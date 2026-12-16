import { useCallback } from 'react';
import { useRouter } from 'expo-router';

// Leaves the current screen. Back when there is somewhere to go back to;
// otherwise home — a screen opened directly, with no history behind it, would
// leave a plain `back()` doing nothing at all.
export function useClose(): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
}

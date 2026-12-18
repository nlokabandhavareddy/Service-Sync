import { router } from 'expo-router';

export function safeGoBack(fallbackHref: string = '/') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref as any);
  }
}

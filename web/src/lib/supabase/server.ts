import { cookies } from 'next/headers';
import { getProfileBySessionId } from '@/lib/local-db';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';
import { Profile } from '@/types/database';

export async function createServerSupabaseClient() {
  return null;
}

export async function getServerAuthContext(): Promise<{
  userId: string | null;
  profile: Profile | null;
}> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return { userId: null, profile: null };
  }

  const parsed = await verifySessionToken(rawToken);
  if (!parsed) {
    return { userId: null, profile: null };
  }

  const profile = getProfileBySessionId(parsed.sid);
  if (!profile) {
    return { userId: null, profile: null };
  }

  return {
    userId: profile.id,
    profile,
  };
}

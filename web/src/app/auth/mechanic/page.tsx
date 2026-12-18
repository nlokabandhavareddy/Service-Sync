import { redirect } from 'next/navigation';

export default function LegacyAuthMechanicRedirect() {
  redirect('/login/mechanic');
}

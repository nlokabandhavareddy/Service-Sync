import { redirect } from 'next/navigation';

export default function LegacyAuthAdminRedirect() {
  redirect('/login/admin');
}

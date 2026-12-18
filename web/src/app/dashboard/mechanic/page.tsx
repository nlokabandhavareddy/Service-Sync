import { redirect } from 'next/navigation';

export default function LegacyDashboardMechanicRedirect() {
  redirect('/mechanic/dashboard');
}

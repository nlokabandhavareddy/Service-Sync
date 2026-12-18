import { redirect } from 'next/navigation';

export default function LegacyDashboardCustomerRedirect() {
  redirect('/customer/dashboard');
}

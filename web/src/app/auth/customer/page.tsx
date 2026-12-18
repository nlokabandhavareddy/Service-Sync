import { redirect } from 'next/navigation';

export default function LegacyAuthCustomerRedirect() {
  redirect('/login/customer');
}

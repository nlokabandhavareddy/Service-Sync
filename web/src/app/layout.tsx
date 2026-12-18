import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';

export const metadata: Metadata = {
  title: 'ServiceSync | Real-Time Vehicle Service Transparency App',
  description:
    'Your Vehicle. Your Service. Your Control. Digital job cards, visual inspection proof, pre-work estimate approval, and customer-owned service history.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#1E293B] antialiased font-sans flex flex-col selection:bg-[#DBEAFE] selection:text-[#1E293B]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

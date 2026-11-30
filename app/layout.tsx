import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'iLead Global · IT Inventory',
  description: 'Plateforme de gestion et d’analyse de l’inventaire informatique iLead Global',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" data-theme="dark"><body>{children}</body></html>;
}

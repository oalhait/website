import type { Metadata } from 'next';
import SharedDevelopmentStudy from '@/components/bonsai/shared-development-study';

export const metadata: Metadata = { title: 'Shared plant development — Juniper & bean' };
export default function SharedDevelopmentPage() {
  return <SharedDevelopmentStudy />;
}

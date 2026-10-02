import type { Metadata } from 'next';
import JuvenileGrowthStudy from '@/components/bonsai/juvenile-growth-study';

export const metadata: Metadata = { title: 'Young woody plants — Plant genesis' };
export default function JuvenileGrowthPage() {
  return <JuvenileGrowthStudy />;
}

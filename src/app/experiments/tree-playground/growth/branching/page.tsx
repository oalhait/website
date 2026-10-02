import type { Metadata } from 'next';
import BranchingGrowthStudy from '@/components/bonsai/branching-growth-study';

export const metadata: Metadata = { title: 'Branch selection — Plant genesis' };
export default function BranchingGrowthPage() {
  return <BranchingGrowthStudy />;
}

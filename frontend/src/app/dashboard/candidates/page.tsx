import type { Metadata } from 'next';
import { CandidateDirectory } from '@/components/candidate/CandidateDirectory';

export const metadata: Metadata = { title: 'Candidates' };

export default function CandidatesPage() {
  return <CandidateDirectory />;
}

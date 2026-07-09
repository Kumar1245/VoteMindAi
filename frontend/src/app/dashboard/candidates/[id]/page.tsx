import type { Metadata } from 'next';
import { CandidateProfile } from '@/components/candidate/CandidateProfile';

export const metadata: Metadata = { title: 'Candidate Profile' };

export default async function CandidateProfilePage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <CandidateProfile id={id} />;
}

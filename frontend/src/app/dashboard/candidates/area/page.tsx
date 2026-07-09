import type { Metadata } from 'next';
import { CandidateAreaMap } from '@/components/maps';

export const metadata: Metadata = { title: 'Candidate Area Map' };

export default function CandidateAreaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">📍 Your Campaign Area</h1>
        <p className="text-gray-600 mt-2">View candidates in your area and campaign locations</p>
      </div>
      <CandidateAreaMap />
    </div>
  );
}

export const userRoles = ['citizen', 'candidate', 'consultant', 'admin', 'media'] as const;
export type UserRole = (typeof userRoles)[number];

export interface AuthUser {
  id: string;
  organizationId: string;
  email: string;
  name: string;
  roles: UserRole[];
  candidateProfile?: {
    party: string;
    constituency: string;
    districtCity?: string;
    state: string;
  };
  identityVerification?: {
    mobileVerified: boolean;
    aadhaarStatus: 'pending' | 'verified' | 'rejected';
  };
}

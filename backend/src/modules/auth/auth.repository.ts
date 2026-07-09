import mongoose from 'mongoose';
import { CandidateModel } from '../candidate/candidate.model.js';
import { UserModel } from './auth.model.js';
import type { AuthUser, UserRole } from './auth.types.js';

export interface UserCredentials extends AuthUser {
  passwordHash: string;
}

export class AuthRepository {
  async createUser(input: {
    organizationId: mongoose.Types.ObjectId;
    email: string;
    name: string;
    passwordHash: string;
    mobile: string;
    party: string;
    constituency: string;
    districtCity: string;
    state: string;
  }): Promise<UserCredentials> {
    const user = await UserModel.create({
      organizationId: input.organizationId,
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash,
      mobile: input.mobile,
      candidateProfile: {
        party: input.party,
        constituency: input.constituency,
        districtCity: input.districtCity,
        state: input.state,
      },
      identityVerification: {
        mobileVerifiedAt: new Date(),
        aadhaarMethod: 'offline-ekyc',
        aadhaarStatus: 'pending',
      },
      roles: ['candidate'],
      status: 'active',
    });

    await CandidateModel.create({
      _id: user._id,
      userId: user._id,
      organizationId: input.organizationId,
      name: input.name,
      normalizedName: input.name.toLowerCase().replace(/\s+/g, ' ').trim(),
      party: input.party,
      constituency: input.constituency,
      district: input.districtCity,
      state: input.state,
      electionYear: 2027,
      status: 'active',
      criminalCases: 0,
      biography: `${input.name} is setting up a VoteMind candidate workspace for ${input.constituency}, ${input.state}.`,
      source: { name: 'Candidate workspace registration', verifiedAt: new Date() },
    });

    return {
      id: String(user._id),
      organizationId: String(user.organizationId),
      email: user.email,
      name: user.name,
      roles: user.roles as UserRole[],
      passwordHash: input.passwordHash,
      candidateProfile: {
        party: input.party,
        constituency: input.constituency,
        districtCity: input.districtCity,
        state: input.state,
      },
      identityVerification: {
        mobileVerified: true,
        aadhaarStatus: 'pending',
      },
    };
  }

  async emailExists(email: string): Promise<boolean> {
    return Boolean(await UserModel.exists({ email }));
  }

  async mobileExists(mobile: string): Promise<boolean> {
    return Boolean(await UserModel.exists({ mobile }));
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    if (mongoose.connection.readyState !== 1) return null;
    const user = await UserModel.findOne({ email, status: 'active' }).select('+passwordHash').lean();
    if (!user) return null;
    return {
      id: String(user._id),
      organizationId: String(user.organizationId),
      email: user.email,
      name: user.name,
      roles: user.roles as UserRole[],
      passwordHash: user.passwordHash,
      ...(user.candidateProfile ? {
        candidateProfile: {
          party: user.candidateProfile.party,
          constituency: user.candidateProfile.constituency,
          ...(user.candidateProfile.districtCity ? { districtCity: user.candidateProfile.districtCity } : {}),
          state: user.candidateProfile.state,
        },
      } : {}),
      ...(user.identityVerification ? {
        identityVerification: {
          mobileVerified: Boolean(user.identityVerification.mobileVerifiedAt),
          aadhaarStatus: user.identityVerification.aadhaarStatus,
        },
      } : {}),
    };
  }

  async findCredentialsById(id: string): Promise<UserCredentials | null> {
    if (mongoose.connection.readyState !== 1 || !mongoose.isValidObjectId(id)) return null;
    const user = await UserModel.findOne({ _id: id, status: 'active' }).select('+passwordHash').lean();
    if (!user) return null;
    return {
      id: String(user._id),
      organizationId: String(user.organizationId),
      email: user.email,
      name: user.name,
      roles: user.roles as UserRole[],
      passwordHash: user.passwordHash,
      ...(user.candidateProfile ? {
        candidateProfile: {
          party: user.candidateProfile.party,
          constituency: user.candidateProfile.constituency,
          ...(user.candidateProfile.districtCity ? { districtCity: user.candidateProfile.districtCity } : {}),
          state: user.candidateProfile.state,
        },
      } : {}),
      ...(user.identityVerification ? {
        identityVerification: {
          mobileVerified: Boolean(user.identityVerification.mobileVerifiedAt),
          aadhaarStatus: user.identityVerification.aadhaarStatus,
        },
      } : {}),
    };
  }
}

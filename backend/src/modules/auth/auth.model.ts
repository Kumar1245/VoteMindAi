import mongoose, { type InferSchemaType, type Model } from 'mongoose';
import { userRoles } from './auth.types.js';

const userSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, sparse: true, trim: true, index: true },
    candidateProfile: {
      party: { type: String, required: true, trim: true },
      constituency: { type: String, required: true, trim: true },
      districtCity: { type: String, trim: true },
      state: { type: String, required: true, trim: true },
    },
    identityVerification: {
      mobileVerifiedAt: { type: Date, required: true },
      aadhaarMethod: { type: String, enum: ['offline-ekyc'], default: 'offline-ekyc' },
      aadhaarStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    },
    roles: [{ type: String, enum: userRoles, default: 'citizen' }],
    status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active', index: true },
    lastLoginAt: Date,
  },
  { timestamps: true, versionKey: false },
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export const UserModel: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument> | undefined) ?? mongoose.model<UserDocument>('User', userSchema);

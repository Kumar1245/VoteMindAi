import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const candidateSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true, index: true },
  name: { type: String, required: true, trim: true, index: true },
  normalizedName: { type: String, required: true, trim: true, index: true },
  party: { type: String, required: true, trim: true, index: true },
  constituency: { type: String, trim: true, index: true },
  district: { type: String, trim: true, index: true },
  state: { type: String, trim: true, index: true },
  constituencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Geography', index: true },
  electionYear: { type: Number, index: true },
  status: { type: String, enum: ['active', 'monitoring', 'inactive'], default: 'active', index: true },
  profileImageUrl: String,
  education: String,
  profession: String,
  assets: { type: Number, min: 0 },
  liabilities: { type: Number, min: 0 },
  criminalCases: { type: Number, min: 0, default: 0 },
  biography: String,
  source: { name: String, url: String, verifiedAt: Date },
}, { timestamps: true, versionKey: false });

candidateSchema.index({ normalizedName: 1, party: 1, electionYear: 1, constituencyId: 1 });
export type CandidateDocument = InferSchemaType<typeof candidateSchema>;
export const CandidateModel: Model<CandidateDocument> =
  (mongoose.models.Candidate as Model<CandidateDocument> | undefined) ?? mongoose.model('Candidate', candidateSchema);

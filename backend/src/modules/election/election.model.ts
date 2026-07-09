import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const electionResultSchema = new mongoose.Schema({
  electionType: { type: String, enum: ['lok_sabha', 'vidhan_sabha', 'panchayat', 'municipal'], required: true, index: true },
  year: { type: Number, required: true, index: true },
  constituencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Geography', required: true, index: true },
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true, index: true },
  party: { type: String, required: true, trim: true, index: true },
  votes: { type: Number, required: true, min: 0 },
  voteShare: { type: Number, required: true, min: 0, max: 100 },
  position: { type: Number, required: true, min: 1 },
  turnout: { type: Number, min: 0, max: 100 },
  source: { name: String, url: String, importedAt: Date },
}, { timestamps: true, versionKey: false });

electionResultSchema.index({ electionType: 1, year: 1, constituencyId: 1, candidateId: 1 }, { unique: true });
export type ElectionResultDocument = InferSchemaType<typeof electionResultSchema>;
export const ElectionResultModel: Model<ElectionResultDocument> =
  (mongoose.models.ElectionResult as Model<ElectionResultDocument> | undefined) ?? mongoose.model('ElectionResult', electionResultSchema);

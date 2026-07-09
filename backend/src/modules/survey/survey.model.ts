import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const optionSchema = new mongoose.Schema({ label: { type: String, required: true }, value: { type: String, required: true } }, { _id: false });
const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true },
  type: { type: String, enum: ['single_choice', 'multiple_choice', 'rating', 'text', 'yes_no'], required: true },
  required: { type: Boolean, default: true },
  options: [optionSchema],
}, { _id: true });

const surveySchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: String,
  status: { type: String, enum: ['draft', 'published', 'closed', 'archived'], default: 'draft', index: true },
  geographyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Geography', index: true }],
  languages: [{ type: String, default: 'en' }],
  questions: { type: [questionSchema], validate: [(value: unknown[]) => value.length > 0, 'At least one question is required'] },
  publishedAt: Date,
  closesAt: Date,
  responseCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true, versionKey: false });
surveySchema.index({ organizationId: 1, status: 1, createdAt: -1 });

const responseSchema = new mongoose.Schema({
  surveyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true, index: true },
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  geographyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Geography', index: true },
  respondentHash: { type: String, required: true },
  demographics: { ageBand: String, gender: String, community: String, occupation: String },
  answers: [{ questionId: mongoose.Schema.Types.ObjectId, value: mongoose.Schema.Types.Mixed }],
  source: { type: String, enum: ['web', 'field_app', 'import', 'api'], default: 'web' },
  submittedAt: { type: Date, default: Date.now, index: true },
}, { versionKey: false });
responseSchema.index({ surveyId: 1, respondentHash: 1 }, { unique: true });

export type SurveyDocument = InferSchemaType<typeof surveySchema>;
export type SurveyResponseDocument = InferSchemaType<typeof responseSchema>;
export const SurveyModel: Model<SurveyDocument> =
  (mongoose.models.Survey as Model<SurveyDocument> | undefined) ?? mongoose.model('Survey', surveySchema);
export const SurveyResponseModel: Model<SurveyResponseDocument> =
  (mongoose.models.SurveyResponse as Model<SurveyResponseDocument> | undefined) ?? mongoose.model('SurveyResponse', responseSchema);

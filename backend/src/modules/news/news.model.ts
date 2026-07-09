import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const newsArticleSchema = new mongoose.Schema({
  canonicalUrlHash: { type: String, required: true, unique: true },
  url: { type: String, required: true },
  title: { type: String, required: true, trim: true, index: 'text' },
  summary: String,
  sourceName: { type: String, required: true, index: true },
  author: String,
  language: { type: String, default: 'en', index: true },
  publishedAt: { type: Date, required: true, index: true },
  geographyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Geography', index: true }],
  candidateIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', index: true }],
  categories: [String],
  sentiment: {
    label: { type: String, enum: ['positive', 'neutral', 'negative'] },
    score: { type: Number, min: -1, max: 1 },
    confidence: { type: Number, min: 0, max: 1 },
    modelVersion: String,
  },
  ingestionProvider: String,
  analyzedAt: Date,
}, { timestamps: true, versionKey: false });
newsArticleSchema.index({ publishedAt: -1, 'sentiment.label': 1 });

export type NewsArticleDocument = InferSchemaType<typeof newsArticleSchema>;
export const NewsArticleModel: Model<NewsArticleDocument> =
  (mongoose.models.NewsArticle as Model<NewsArticleDocument> | undefined) ?? mongoose.model('NewsArticle', newsArticleSchema);

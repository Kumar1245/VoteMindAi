import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const campaignTaskSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: String,
  category: { type: String, enum: ['event', 'door_to_door', 'digital', 'media', 'volunteer', 'research', 'meeting'], index: true },
  status: { type: String, enum: ['todo', 'in_progress', 'blocked', 'completed'], default: 'todo', index: true },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  assigneeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  geographyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Geography' }],
  dueAt: { type: Date, index: true },
  completedAt: Date,
  aiGenerated: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });
campaignTaskSchema.index({ organizationId: 1, status: 1, dueAt: 1 });

export type CampaignTaskDocument = InferSchemaType<typeof campaignTaskSchema>;
export const CampaignTaskModel: Model<CampaignTaskDocument> =
  (mongoose.models.CampaignTask as Model<CampaignTaskDocument> | undefined) ?? mongoose.model('CampaignTask', campaignTaskSchema);

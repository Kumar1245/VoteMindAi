import mongoose, { type InferSchemaType, type Model } from 'mongoose';

const geographySchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true, index: true },
  type: { type: String, enum: ['state', 'district', 'constituency', 'block', 'village', 'ward'], required: true, index: true },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Geography', index: true },
  stateCode: { type: String, required: true, index: true },
  constituencyType: { type: String, enum: ['lok_sabha', 'vidhan_sabha', 'panchayat', 'municipal'] },
  reservation: { type: String, enum: ['general', 'sc', 'st', 'obc', 'women'] },
  electors: { type: Number, min: 0 },
  location: { type: { type: String, enum: ['Point'] }, coordinates: [Number] },
}, { timestamps: true, versionKey: false });

geographySchema.index({ parentId: 1, type: 1, name: 1 });
geographySchema.index({ location: '2dsphere' });

export type GeographyDocument = InferSchemaType<typeof geographySchema>;
export const GeographyModel: Model<GeographyDocument> =
  (mongoose.models.Geography as Model<GeographyDocument> | undefined) ?? mongoose.model('Geography', geographySchema);

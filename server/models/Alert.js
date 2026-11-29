import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    cardId:   { type: String, required: true },
    cardName: { type: String, required: true },
    changes:  { type: String, required: true }, // human-readable summary from Groq
    status:   { type: String, enum: ['pending', 'dismissed', 'applied'], default: 'pending' },
    checkedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('Alert', alertSchema);

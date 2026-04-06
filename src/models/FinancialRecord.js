const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  amount:   { type: Number, required: true, min: 0.01 },
  type:     { type: String, required: true, enum: ['income', 'expense'] },
  category: { type: String, required: true, trim: true },
  date:     { type: Date, required: true },
  notes:    { type: String, trim: true, maxlength: 500, default: null },
  createdBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  deletedAt:{ type: Date, default: null }
}, { timestamps: true });

// Only return non-deleted records by default
recordSchema.index({ deletedAt: 1 });
recordSchema.index({ date: -1 });
recordSchema.index({ type: 1 });
recordSchema.index({ category: 1 });

module.exports = mongoose.model('FinancialRecord', recordSchema);

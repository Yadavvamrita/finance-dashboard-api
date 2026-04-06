const FinancialRecord = require('../models/FinancialRecord');

function buildFilter({ type, category, dateFrom, dateTo, search }) {
  const filter = { deletedAt: null };
  if (type)     filter.type     = type;
  if (category) filter.category = category;
  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) filter.date.$gte = new Date(dateFrom);
    if (dateTo)   filter.date.$lte = new Date(dateTo + 'T23:59:59.999Z');
  }
  if (search) filter.notes = { $regex: search, $options: 'i' };
  return filter;
}

function buildSort(sort = 'date', order = 'desc') {
  const validSorts = { date: 'date', amount: 'amount', category: 'category', created_at: 'createdAt' };
  const field = validSorts[sort] || 'date';
  return { [field]: order === 'asc' ? 1 : -1 };
}

async function listRecords(filters = {}, { page = 1, limit = 20, sort, order } = {}) {
  const filter = buildFilter(filters);
  const sortObj = buildSort(sort, order);
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    FinancialRecord.find(filter).populate('createdBy', 'name email').sort(sortObj).skip(skip).limit(Number(limit)),
    FinancialRecord.countDocuments(filter)
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } };
}

async function getRecordById(id) {
  let record;
  try {
    record = await FinancialRecord.findOne({ _id: id, deletedAt: null }).populate('createdBy', 'name email');
  } catch {
    record = null;
  }
  if (!record) { const err = new Error('Record not found'); err.status = 404; throw err; }
  return record;
}

async function createRecord({ amount, type, category, date, notes }, userId) {
  const record = await FinancialRecord.create({ amount, type, category, date: new Date(date), notes, createdBy: userId });
  return record.populate('createdBy', 'name email');
}

async function updateRecord(id, { amount, type, category, date, notes }) {
  const update = {};
  if (amount   !== undefined) update.amount   = amount;
  if (type     !== undefined) update.type     = type;
  if (category !== undefined) update.category = category;
  if (date     !== undefined) update.date     = new Date(date);
  if (notes    !== undefined) update.notes    = notes;

  if (!Object.keys(update).length) {
    const err = new Error('No fields to update'); err.status = 400; throw err;
  }

  let record;
  try {
    record = await FinancialRecord.findOneAndUpdate(
      { _id: id, deletedAt: null }, update, { new: true, runValidators: true }
    ).populate('createdBy', 'name email');
  } catch {
    record = null;
  }
  if (!record) { const err = new Error('Record not found'); err.status = 404; throw err; }
  return record;
}

async function deleteRecord(id) {
  let record;
  try {
    record = await FinancialRecord.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { deletedAt: new Date() },
      { new: true }
    );
  } catch {
    record = null;
  }
  if (!record) { const err = new Error('Record not found'); err.status = 404; throw err; }
}

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };

const FinancialRecord = require('../models/FinancialRecord');

const BASE_MATCH = { deletedAt: null };

async function getSummary() {
  const result = await FinancialRecord.aggregate([
    { $match: BASE_MATCH },
    {
      $group: {
        _id: null,
        total_income:   { $sum: { $cond: [{ $eq: ['$type', 'income']  }, '$amount', 0] } },
        total_expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        total_records:  { $sum: 1 }
      }
    }
  ]);

  const r = result[0] || { total_income: 0, total_expenses: 0, total_records: 0 };
  return {
    total_income:   r.total_income,
    total_expenses: r.total_expenses,
    net_balance:    r.total_income - r.total_expenses,
    total_records:  r.total_records
  };
}

async function getCategoryBreakdown({ type } = {}) {
  const match = { ...BASE_MATCH };
  if (type) match.type = type;

  return FinancialRecord.aggregate([
    { $match: match },
    {
      $group: {
        _id:        { category: '$category', type: '$type' },
        total:      { $sum: '$amount' },
        count:      { $sum: 1 },
        average:    { $avg: '$amount' },
        min_amount: { $min: '$amount' },
        max_amount: { $max: '$amount' }
      }
    },
    {
      $project: {
        _id: 0,
        category: '$_id.category',
        type:     '$_id.type',
        total: 1, count: 1, average: 1, min_amount: 1, max_amount: 1
      }
    },
    { $sort: { total: -1 } }
  ]);
}

async function getMonthlyTrends({ year, months = 12 } = {}) {
  const targetYear = Number(year) || new Date().getFullYear();
  const start = new Date(`${targetYear}-01-01`);
  const end   = new Date(`${targetYear}-12-31T23:59:59.999Z`);

  return FinancialRecord.aggregate([
    { $match: { ...BASE_MATCH, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
        income:   { $sum: { $cond: [{ $eq: ['$type', 'income']  }, '$amount', 0] } },
        expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        count:    { $sum: 1 }
      }
    },
    {
      $project: {
        _id: 0, month: '$_id', income: 1, expenses: 1, count: 1,
        net: { $subtract: ['$income', '$expenses'] }
      }
    },
    { $sort: { month: -1 } },
    { $limit: Number(months) }
  ]);
}

async function getWeeklyTrends({ weeks = 8 } = {}) {
  const since = new Date();
  since.setDate(since.getDate() - Number(weeks) * 7);

  return FinancialRecord.aggregate([
    { $match: { ...BASE_MATCH, date: { $gte: since } } },
    {
      $group: {
        _id:      { $dateToString: { format: '%Y-W%V', date: '$date' } },
        income:   { $sum: { $cond: [{ $eq: ['$type', 'income']  }, '$amount', 0] } },
        expenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        count:    { $sum: 1 }
      }
    },
    { $project: { _id: 0, week: '$_id', income: 1, expenses: 1, count: 1 } },
    { $sort: { week: -1 } }
  ]);
}

async function getRecentActivity({ limit = 10 } = {}) {
  return FinancialRecord.find(BASE_MATCH)
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .limit(Number(limit));
}

async function getTopCategories({ limit = 5, type } = {}) {
  const match = { ...BASE_MATCH };
  if (type) match.type = type;

  return FinancialRecord.aggregate([
    { $match: match },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $project: { _id: 0, category: '$_id', total: 1, count: 1 } },
    { $sort: { total: -1 } },
    { $limit: Number(limit) }
  ]);
}

module.exports = {
  getSummary, getCategoryBreakdown, getMonthlyTrends,
  getWeeklyTrends, getRecentActivity, getTopCategories
};

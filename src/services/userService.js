const User = require('../models/User');

async function listUsers({ page = 1, limit = 20, role, status } = {}) {
  const filter = {};
  if (role)   filter.role   = role;
  if (status) filter.status = status;

  const skip  = (page - 1) * limit;
  const [data, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter)
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) } };
}

async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) { const err = new Error('User not found'); err.status = 404; throw err; }
  return user;
}

async function createUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) { const err = new Error('Email already in use'); err.status = 409; throw err; }
  return User.create({ name, email, password, role });
}

async function updateUser(id, { name, role, status }) {
  const update = {};
  if (name   !== undefined) update.name   = name;
  if (role   !== undefined) update.role   = role;
  if (status !== undefined) update.status = status;

  if (!Object.keys(update).length) {
    const err = new Error('No fields to update'); err.status = 400; throw err;
  }

  const user = await User.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!user) { const err = new Error('User not found'); err.status = 404; throw err; }
  return user;
}

async function deleteUser(id, requesterId) {
  if (id === requesterId) {
    const err = new Error('Cannot delete your own account'); err.status = 400; throw err;
  }
  const result = await User.findByIdAndDelete(id);
  if (!result) { const err = new Error('User not found'); err.status = 404; throw err; }
}

module.exports = { listUsers, getUserById, createUser, updateUser, deleteUser };

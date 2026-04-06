const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

async function register({ name, email, password, role = 'viewer' }) {
  const existing = await User.findOne({ email });
  if (existing) {
    const err = new Error('Email already registered'); err.status = 409; throw err;
  }
  const user = await User.create({ name, email, password, role });
  return { user, token: generateToken(user) };
}

async function login({ email, password }) {
  // Need password field for comparison — select it explicitly
  const user = await User.findOne({ email }).select('+password');

  //  Fix #4: await async comparePassword
  const passwordMatch = user && await user.comparePassword(password);
  if (!user || !passwordMatch) {
    const err = new Error('Invalid email or password'); err.status = 401; throw err;
  }
  if (user.status === 'inactive') {
    const err = new Error('Account is inactive'); err.status = 403; throw err;
  }

  // Return user without password (toJSON strips it)
  return { user, token: generateToken(user) };
}

module.exports = { register, login };

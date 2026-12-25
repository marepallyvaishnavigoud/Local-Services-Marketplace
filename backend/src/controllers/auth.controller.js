const authService = require('../services/auth.service');
const { loginSchema, registerSchema } = require('../validators/auth.validator');

function validationFailure(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Invalid request body',
    errors: error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

async function register(req, res, next) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);

  try {
    const user = await authService.register(parsed.data);
    return res.status(201).json({ success: true, user });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return validationFailure(res, parsed.error);

  try {
    const result = await authService.login(parsed.data);
    return res.json({ success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getUserById(req.user.id);
    if (!user) return res.status(401).json({ success: false, message: 'User account is unavailable' });
    return res.json({ success: true, user });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  return res.json({ success: true, message: 'Logged out. Discard the token on the client.' });
}

module.exports = { login, logout, me, register };

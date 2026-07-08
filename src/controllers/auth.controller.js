const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
};

const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(401).json({ error: "Email ou mot de passe incorrect" });
    }

    // Check if account is currently locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remaining = Math.ceil((user.lockedUntil - new Date()) / 1000 / 60);
      return res.status(423).json({
        error: `Compte bloqué. Réessayez dans ${remaining} minute(s).`,
        lockedUntil: user.lockedUntil,
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      const newAttempts = user.loginAttempts + 1;

      if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
        // Lock the account
        const lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
        await prisma.user.update({
          where: { id: user.id },
          data: { loginAttempts: newAttempts, lockedUntil },
        });
        return res.status(423).json({
          error: `Nombre maximum de tentatives atteint. Compte bloqué pour 15 minutes.`,
          lockedUntil,
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { loginAttempts: newAttempts },
      });

      const remaining = MAX_LOGIN_ATTEMPTS - newAttempts;
      return res.status(401).json({
        error: `Email ou mot de passe incorrect. ${remaining} tentative(s) restante(s).`,
        attemptsLeft: remaining,
      });
    }

    // Successful login — reset attempts and lock
    await prisma.user.update({
      where: { id: user.id },
      data: { loginAttempts: 0, lockedUntil: null },
    });

    const { passwordHash, loginAttempts, lockedUntil, ...safeUser } = user;
    res.json({ token: signToken(user), user: safeUser });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res) => {
  res.json({ message: "Logged out successfully" });
};

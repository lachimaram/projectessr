const bcrypt = require("bcryptjs");
const prisma = require("../config/prisma");

const SAFE = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

exports.getMe = async (req, res, next) => {
  try {
    res.json(
      await prisma.user.findUnique({
        where: { id: req.user.id },
        select: SAFE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.updateMe = async (req, res, next) => {
  try {
    const { name, email, password, avatarUrl } = req.body;
    const data = {};

    if (name !== undefined) data.name = name;
    if (email !== undefined) data.email = email;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl || null;
    if (password) data.passwordHash = await bcrypt.hash(password, 10);

    res.json(
      await prisma.user.update({
        where: { id: req.user.id },
        data,
        select: SAFE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image requise" });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;

    res.json(
      await prisma.user.update({
        where: { id: req.user.id },
        data: { avatarUrl },
        select: SAFE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.deleteMe = async (req, res, next) => {
  try {
    await prisma.user.delete({ where: { id: req.user.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

exports.getAllergens = async (req, res, next) => {
  try {
    res.json(
      await prisma.userAllergen.findMany({
        where: { userId: req.user.id },
        include: { allergen: true },
        orderBy: { allergen: { name: "asc" } },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.addAllergen = async (req, res, next) => {
  try {
    const { allergenId, severity = "intolerance" } = req.body;
    const row = await prisma.userAllergen.upsert({
      where: {
        userId_allergenId: {
          userId: req.user.id,
          allergenId: Number(allergenId),
        },
      },
      update: { severity },
      create: { userId: req.user.id, allergenId: Number(allergenId), severity },
      include: { allergen: true },
    });
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
};

exports.removeAllergen = async (req, res, next) => {
  try {
    await prisma.userAllergen.delete({
      where: {
        userId_allergenId: {
          userId: req.user.id,
          allergenId: Number(req.params.allergenId),
        },
      },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

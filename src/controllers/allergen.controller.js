const prisma = require("../config/prisma");

exports.getAll = async (req, res, next) => {
  try {
    res.json(await prisma.allergen.findMany({ orderBy: { name: "asc" } }));
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    res.json(
      await prisma.allergen.findUniqueOrThrow({
        where: { id: Number(req.params.id) },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, slug, iconUrl } = req.body;
    res
      .status(201)
      .json(await prisma.allergen.create({ data: { name, slug, iconUrl } }));
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { name, slug, iconUrl } = req.body;
    res.json(
      await prisma.allergen.update({
        where: { id: Number(req.params.id) },
        data: { name, slug, iconUrl },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await prisma.allergen.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

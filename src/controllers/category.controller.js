const prisma = require("../config/prisma");

exports.getAll = async (req, res, next) => {
  try {
    res.json(
      await prisma.category.findMany({
        where: { parentId: null },
        include: { children: { orderBy: { name: "asc" } } },
        orderBy: { name: "asc" },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    res.json(
      await prisma.category.findUniqueOrThrow({
        where: { id: Number(req.params.id) },
        include: { children: true, parent: true },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, parentId } = req.body;
    res.status(201).json(
      await prisma.category.create({
        data: { name, parentId: parentId ? Number(parentId) : null },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { name, parentId } = req.body;
    res.json(
      await prisma.category.update({
        where: { id: Number(req.params.id) },
        data: {
          name,
          parentId:
            parentId !== undefined
              ? parentId
                ? Number(parentId)
                : null
              : undefined,
        },
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await prisma.category.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

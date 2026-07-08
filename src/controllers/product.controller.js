const prisma = require("../config/prisma");

const INCLUDE = {
  category: { include: { parent: true } },
  allergens: { include: { allergen: true } },
};

function normalizeBarcode(value = "") {
  return String(value).trim().replace(/\D/g, "");
}

function getBarcodeCandidates(value = "") {
  const normalized = normalizeBarcode(value);
  if (!normalized) {
    return [];
  }

  const variants = new Set([normalized]);

  if (normalized.length === 12) {
    variants.add(`0${normalized}`);
  }

  if (normalized.length === 13 && normalized.startsWith("0")) {
    variants.add(normalized.slice(1));
  }

  return Array.from(variants);
}

exports.getAll = async (req, res, next) => {
  try {
    const { search, categoryId, brand, page = 1, limit = 100 } = req.query;
    const where = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { brand: { contains: search } },
        { category: { name: { contains: search } } },
      ];
    }
    if (categoryId) where.categoryId = Number(categoryId);
    if (brand) where.brand = { contains: brand };
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        include: INCLUDE,
        skip,
        take: Number(limit),
        orderBy: { name: "asc" },
      }),
      prisma.product.count({ where }),
    ]);
    res.json({
      data,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    res.json(
      await prisma.product.findFirstOrThrow({
        where: { id: Number(req.params.id), isActive: true },
        include: INCLUDE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.getByBarcode = async (req, res, next) => {
  try {
    const barcodeCandidates = getBarcodeCandidates(req.params.barcode);

    res.json(
      await prisma.product.findFirstOrThrow({
        where: { barcode: { in: barcodeCandidates }, isActive: true },
        include: INCLUDE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, barcode, brand, imageUrl, ingredients, categoryId } =
      req.body;
    const uploadedImageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : imageUrl;
    const normalizedBarcode = normalizeBarcode(barcode);

    if (!normalizedBarcode) {
      return res.status(400).json({ error: "Barcode invalide" });
    }

    res.status(201).json(
      await prisma.product.create({
        data: {
          name,
          barcode: normalizedBarcode,
          brand,
          imageUrl: uploadedImageUrl,
          ingredients,
          categoryId: Number(categoryId),
        },
        include: INCLUDE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { name, barcode, brand, imageUrl, ingredients, categoryId } =
      req.body;
    const data = {};

    if (name) data.name = name;
    if (barcode) data.barcode = normalizeBarcode(barcode);
    if (brand) data.brand = brand;
    if (req.file) {
      data.imageUrl = `/uploads/${req.file.filename}`;
    } else if (imageUrl) {
      data.imageUrl = imageUrl;
    }
    if (ingredients) data.ingredients = ingredients;
    if (categoryId) data.categoryId = Number(categoryId);

    res.json(
      await prisma.product.update({
        where: { id: Number(req.params.id) },
        data,
        include: INCLUDE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const productId = Number(req.params.id);

    await prisma.$transaction(async (tx) => {
      await tx.alternative.deleteMany({
        where: {
          OR: [{ unsafeProductId: productId }, { safeProductId: productId }],
        },
      });

      await tx.scanHistory.deleteMany({ where: { productId } });

      await tx.product.delete({ where: { id: productId } });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

exports.getAllergens = async (req, res, next) => {
  try {
    res.json(
      await prisma.productAllergen.findMany({
        where: { productId: Number(req.params.id) },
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
    const { allergenId, level = "present" } = req.body;
    const row = await prisma.productAllergen.upsert({
      where: {
        productId_allergenId: {
          productId: Number(req.params.id),
          allergenId: Number(allergenId),
        },
      },
      update: { level },
      create: {
        productId: Number(req.params.id),
        allergenId: Number(allergenId),
        level,
      },
      include: { allergen: true },
    });
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
};

exports.removeAllergen = async (req, res, next) => {
  try {
    await prisma.productAllergen.delete({
      where: {
        productId_allergenId: {
          productId: Number(req.params.id),
          allergenId: Number(req.params.allergenId),
        },
      },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const prisma = require("../config/prisma");

const PRODUCT_INCLUDE = {
  category: true,
  allergens: { include: { allergen: true } },
};

const INCLUDE = {
  unsafeProduct: {
    include: PRODUCT_INCLUDE,
  },
  safeProduct: {
    include: PRODUCT_INCLUDE,
  },
};

async function getCuratedAlternativeProducts(unsafeProductId, limit = 6) {
  const unsafeProduct = await prisma.product.findFirst({
    where: { id: Number(unsafeProductId), isActive: true },
    include: PRODUCT_INCLUDE,
  });

  if (!unsafeProduct) {
    return null;
  }

  const relatedProducts = await prisma.product.findMany({
    where: {
      name: unsafeProduct.name,
      categoryId: unsafeProduct.categoryId,
      isActive: true,
    },
    select: { id: true },
    // Hard cap related products to keep lookup fast on large datasets.
    take: 30,
  });

  const relatedUnsafeIds = [
    ...new Set([
      unsafeProduct.id,
      ...relatedProducts.map((product) => product.id),
    ]),
  ];

  const curatedRows = await prisma.alternative.findMany({
    where: {
      unsafeProductId: { in: relatedUnsafeIds },
      safeProductId: { not: unsafeProduct.id },
      safeProduct: { isActive: true },
    },
    include: {
      safeProduct: {
        include: PRODUCT_INCLUDE,
      },
    },
    orderBy: { id: "asc" },
    // Fetch a bounded window, then dedupe in-memory.
    take: Math.max(limit * 6, 24),
  });

  const alternatives = [];

  for (const item of curatedRows) {
    const candidate = item.safeProduct;

    if (candidate.id === unsafeProduct.id) {
      continue;
    }

    if (!alternatives.some((product) => product.id === candidate.id)) {
      alternatives.push(candidate);
    }

    if (alternatives.length >= limit) {
      break;
    }
  }

  return { unsafeProduct, alternatives };
}

async function getSafeAlternativeProducts(unsafeProductId, userId, limit = 6) {
  const alternativeContext = await getCuratedAlternativeProducts(
    unsafeProductId,
    limit,
  );

  if (!alternativeContext) {
    return null;
  }

  const { unsafeProduct, alternatives: curatedAlternatives } =
    alternativeContext;

  const userAllergens = userId
    ? await prisma.userAllergen.findMany({
        where: { userId: Number(userId) },
      })
    : [];

  const blockedAllergenIds = new Set(
    userAllergens.map((entry) => entry.allergenId),
  );

  const merged = [];

  for (const candidate of curatedAlternatives) {
    const isUnsafe = candidate.allergens.some((entry) =>
      blockedAllergenIds.has(entry.allergenId),
    );

    if (!isUnsafe && !merged.some((product) => product.id === candidate.id)) {
      merged.push(candidate);
    }
  }

  if (merged.length < limit) {
    // No fallback — only return admin-defined alternatives
  }

  return merged.slice(0, limit);
}

exports.getSafeAlternativeProducts = getSafeAlternativeProducts;

exports.getForProduct = async (req, res, next) => {
  try {
    const curatedResult = await getCuratedAlternativeProducts(
      req.params.unsafeProductId,
      6,
    );

    if (!curatedResult) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }

    const alternatives = curatedResult.alternatives;

    res.json(alternatives);
  } catch (err) {
    next(err);
  }
};

exports.getAdminForProduct = async (req, res, next) => {
  try {
    const unsafeProductId = Number(req.params.unsafeProductId);
    const rows = await prisma.alternative.findMany({
      where: { unsafeProductId },
      include: {
        safeProduct: {
          include: PRODUCT_INCLUDE,
        },
      },
      orderBy: { id: "asc" },
    });

    res.json(rows);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { unsafeProductId, safeProductId } = req.body;
    res.status(201).json(
      await prisma.alternative.upsert({
        where: {
          unsafeProductId_safeProductId: {
            unsafeProductId: Number(unsafeProductId),
            safeProductId: Number(safeProductId),
          },
        },
        update: {},
        create: {
          unsafeProductId: Number(unsafeProductId),
          safeProductId: Number(safeProductId),
        },
        include: INCLUDE,
      }),
    );
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await prisma.alternative.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const prisma = require("../config/prisma");

const PRODUCT_INCLUDE = {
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

// ===============================
// 📋 GET PENDING
// ===============================
exports.getPending = async (req, res) => {
  const data = await prisma.productSubmission.findMany({
    where: { status: "pending" },
    include: {
      submittedBy: true,
      category: true,
      product: true,
    },
    orderBy: { submittedAt: "desc" },
  });

  res.json(data);
};

// ===============================
// 📋 GET ALL
// ===============================
exports.getAll = async (req, res) => {
  const data = await prisma.productSubmission.findMany({
    include: {
      submittedBy: true,
      category: true,
      product: true,
    },
    orderBy: { submittedAt: "desc" },
  });

  res.json(data);
};

exports.getUsers = async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      role: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(users);
};

exports.deleteUser = async (req, res) => {
  const userId = Number(req.params.id);

  if (req.user.id === userId) {
    return res
      .status(400)
      .json({
        error:
          "Vous ne pouvez pas supprimer votre propre compte depuis l'administration.",
      });
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (!user) {
    return res.status(404).json({ error: "Utilisateur introuvable." });
  }

  await prisma.user.delete({ where: { id: userId } });
  res.status(204).send();
};

exports.getUserScans = async (req, res) => {
  const userId = Number(req.params.id);
  const limit = Number(req.query.limit || 50);

  const history = await prisma.scanHistory.findMany({
    where: { userId },
    include: {
      product: {
        select: { id: true, name: true, brand: true, barcode: true },
      },
    },
    orderBy: { scannedAt: "desc" },
    take: limit,
  });

  res.json(history);
};

exports.getScanHistory = async (req, res) => {
  const limit = Number(req.query.limit || 100);

  const history = await prisma.scanHistory.findMany({
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true },
      },
      product: {
        select: { id: true, name: true, brand: true, barcode: true },
      },
    },
    orderBy: { scannedAt: "desc" },
    take: limit,
  });

  res.json(history);
};

exports.getSystemActivity = async (req, res) => {
  const [
    usersCount,
    productsCount,
    allergensCount,
    categoriesCount,
    alternativesCount,
    scansCount,
    pendingSubmissions,
    recentScans,
    recentSubmissions,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.product.count(),
    prisma.allergen.count(),
    prisma.category.count(),
    prisma.alternative.count(),
    prisma.scanHistory.count(),
    prisma.productSubmission.count({ where: { status: "pending" } }),
    prisma.scanHistory.findMany({
      take: 10,
      orderBy: { scannedAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { name: true, brand: true } },
      },
    }),
    prisma.productSubmission.findMany({
      take: 10,
      orderBy: { submittedAt: "desc" },
      include: {
        submittedBy: { select: { name: true, email: true } },
        category: { select: { name: true } },
      },
    }),
  ]);

  const recentActivity = [
    ...recentScans.map((scan) => ({
      id: `scan-${scan.id}`,
      type: "scan",
      createdAt: scan.scannedAt,
      title: `${scan.user?.name || scan.user?.email || "User"} scanned ${scan.product?.name || "a product"}`,
      details: {
        product: scan.product,
        user: scan.user,
        isSafe: scan.isSafe,
      },
    })),
    ...recentSubmissions.map((submission) => ({
      id: `submission-${submission.id}`,
      type: `submission-${submission.status}`,
      createdAt: submission.submittedAt,
      title: `${submission.submittedBy?.name || submission.submittedBy?.email || "User"} submitted ${submission.name || "a product"}`,
      details: {
        status: submission.status,
        category: submission.category,
      },
    })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    summary: {
      usersCount,
      productsCount,
      allergensCount,
      categoriesCount,
      alternativesCount,
      scansCount,
      pendingSubmissions,
    },
    recentActivity: recentActivity.slice(0, 20),
  });
};

exports.getProducts = async (req, res, next) => {
  try {
    const { search, categoryId, brand, page = 1, limit = 200 } = req.query;
    const where = {};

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
        include: PRODUCT_INCLUDE,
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

exports.setProductActive = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { isActive } = req.body || {};

    if (typeof isActive !== "boolean") {
      return res
        .status(400)
        .json({ error: "Le champ isActive (boolean) est requis." });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { isActive },
      include: PRODUCT_INCLUDE,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// ===============================
// 🔍 DETAIL
// ===============================
exports.getDetail = async (req, res) => {
  const sub = await prisma.productSubmission.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      submittedBy: true,
      category: true,
      product: true,
      allergens: { include: { allergen: true } },
      images: true,
    },
  });

  if (!sub) return res.status(404).json({ error: "Not found" });

  res.json(sub);
};

// ===============================
// ✅ APPROVE
// ===============================
exports.approveSubmission = async (req, res) => {
  const id = Number(req.params.id);

  const sub = await prisma.productSubmission.findUnique({
    where: { id },
    include: { allergens: true },
  });

  if (!sub) return res.status(404).json({ error: "Not found" });

  if (sub.status !== "pending") {
    return res.status(409).json({
      error: `Cette soumission a déjà été traitée (${sub.status}).`,
    });
  }

  // Admin can override / enrich fields in the request body
  const {
    name = sub.name,
    brand = sub.brand,
    barcode = sub.barcode || "",
    ingredients = sub.ingredients,
    categoryId = sub.categoryId || 1,
    allergens: allergenOverrides,
    alternatives: alternativeIds,
  } = req.body || {};

  const barcodeCandidates = getBarcodeCandidates(barcode);

  const allergensToCreate =
    allergenOverrides &&
    Array.isArray(allergenOverrides) &&
    allergenOverrides.length > 0
      ? allergenOverrides.map((a) => ({
          allergenId: Number(a.allergenId),
          level: a.level || "present",
        }))
      : sub.allergens.map((a) => ({
          allergenId: a.allergenId,
          level: a.level,
        }));

  let product = null;

  if (barcodeCandidates.length > 0) {
    product = await prisma.product.findFirst({
      where: { barcode: { in: barcodeCandidates } },
    });
  }

  if (!product) {
    const productBarcode = barcodeCandidates[0] || Date.now().toString();
    product = await prisma.product.create({
      data: {
        name,
        brand,
        barcode: productBarcode,
        ingredients,
        imageUrl: sub.imageUrl,
        categoryId: Number(categoryId),
        allergens: { create: allergensToCreate },
      },
    });
  }

  // update submission
  await prisma.productSubmission.update({
    where: { id },
    data: {
      status: "approved",
      productId: product.id,
      reviewedById: req.user.id,
      reviewedAt: new Date(),
    },
  });

  // � Create alternative links if provided
  if (
    alternativeIds &&
    Array.isArray(alternativeIds) &&
    alternativeIds.length > 0
  ) {
    for (const safeProductId of alternativeIds) {
      await prisma.alternative.upsert({
        where: {
          unsafeProductId_safeProductId: {
            unsafeProductId: product.id,
            safeProductId: Number(safeProductId),
          },
        },
        update: {},
        create: {
          unsafeProductId: product.id,
          safeProductId: Number(safeProductId),
        },
      });
    }
  }

  // �🔔 notification
  await prisma.notification.create({
    data: {
      userId: sub.submittedById,
      submissionId: sub.id,
      type: "submission_approved",
      title: "Produit validé ✅",
      message: `Ton produit "${sub.name}" a été approuvé`,
    },
  });

  res.json({ message: "Approved", product });
};

// ===============================
// ❌ REJECT
// ===============================
exports.rejectSubmission = async (req, res) => {
  const id = Number(req.params.id);
  const { reason } = req.body;

  if (!reason) {
    return res.status(400).json({ error: "Reason required" });
  }

  const sub = await prisma.productSubmission.findUnique({
    where: { id },
  });

  if (!sub) return res.status(404).json({ error: "Not found" });

  await prisma.productSubmission.update({
    where: { id },
    data: {
      status: "rejected",
      rejectionReason: reason,
      reviewedById: req.user.id,
      reviewedAt: new Date(),
    },
  });

  // 🔔 notification
  await prisma.notification.create({
    data: {
      userId: sub.submittedById,
      submissionId: sub.id,
      type: "submission_rejected",
      title: "Produit refusé ❌",
      message: reason,
    },
  });

  res.json({ message: "Rejected" });
};

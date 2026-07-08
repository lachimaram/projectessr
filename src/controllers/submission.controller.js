const prisma = require("../config/prisma");
const fs = require("fs");
const fetch = require("node-fetch");
const FormData = require("form-data");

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
// 📷 UPLOAD IMAGE (single — used for user submissions)
// ===============================
exports.uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image requise" });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (err) {
    next(err);
  }
};

// ===============================
// 📷📷 UPLOAD IMAGES (multiple — up to 5)
// ===============================
exports.uploadImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "Au moins une image requise" });
    }
    const imageUrls = req.files.map((f) => `/uploads/${f.filename}`);
    res.json({ imageUrls });
  } catch (err) {
    next(err);
  }
};

// ===============================
// �📸 OCR SCAN
// ===============================
exports.ocrScan = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image requise" });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    let ocrText = "";

    try {
      const form = new FormData();
      form.append("file", fs.createReadStream(req.file.path));
      form.append("language", "eng"); // 🔥 mieux que "fre"
      form.append("OCREngine", "2");

      const response = await fetch("https://api.ocr.space/parse/image", {
        method: "POST",
        headers: {
          apikey: process.env.OCR_API_KEY,
          ...form.getHeaders(),
        },
        body: form,
      });

      const data = await response.json();

      ocrText = data?.ParsedResults?.[0]?.ParsedText || "";
    } catch (e) {
      console.warn("❌ OCR error:", e.message);
    }

    res.json({
      imageUrl,
      ocrRawText: ocrText,
      extracted: parseOcr(ocrText),
    });
  } catch (err) {
    next(err);
  }
};

// ===============================
// 🧠 PARSE OCR (AMÉLIORÉ)
// ===============================
function parseOcr(text) {
  if (!text) {
    return {
      name: "",
      brand: "",
      barcode: "",
      ingredients: "",
    };
  }

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const barcodeMatch = text.match(/\b\d{8,13}\b/);

  return {
    name: lines[0] || "",
    brand: lines[1] || "",
    barcode: barcodeMatch ? barcodeMatch[0] : "",
    ingredients:
      lines.find((l) => l.toLowerCase().includes("ingredient")) || "",
  };
}

// ===============================
// ➕ CREATE SUBMISSION
// ===============================
exports.create = async (req, res, next) => {
  try {
    const {
      barcode,
      name,
      brand,
      ingredients,
      categoryId,
      imageUrl,
      imageUrls,
      ocrRawText,
      allergens = [],
    } = req.body;

    const barcodeCandidates = getBarcodeCandidates(barcode || "");

    if (barcodeCandidates.length > 0) {
      const existingProduct = await prisma.product.findFirst({
        where: { barcode: { in: barcodeCandidates } },
        select: { id: true, name: true, barcode: true },
      });

      if (existingProduct) {
        return res.status(409).json({
          error: "Ce produit existe déjà dans la base.",
          product: existingProduct,
        });
      }

      const existingPendingSubmission =
        await prisma.productSubmission.findFirst({
          where: {
            submittedById: req.user.id,
            status: "pending",
            barcode: { in: barcodeCandidates },
          },
          select: { id: true, status: true },
        });

      if (existingPendingSubmission) {
        return res.status(409).json({
          error: "Vous avez déjà une soumission en attente pour ce produit.",
          submissionId: existingPendingSubmission.id,
        });
      }
    }

    const normalizedAllergens = Array.isArray(allergens)
      ? Array.from(
          new Map(
            allergens
              .map((a) => ({
                allergenId: Number(a?.allergenId),
                level: a?.level || "present",
              }))
              .filter((a) => Number.isInteger(a.allergenId) && a.allergenId > 0)
              .map((a) => [a.allergenId, a]),
          ).values(),
        )
      : [];

    // Support both single imageUrl (legacy) and multiple imageUrls[]
    const allImageUrls =
      imageUrls && Array.isArray(imageUrls) && imageUrls.length > 0
        ? imageUrls
        : imageUrl
          ? [imageUrl]
          : [];

    const submission = await prisma.productSubmission.create({
      data: {
        submittedById: req.user.id,
        barcode: barcodeCandidates[0] || null,
        name,
        brand,
        ingredients,
        imageUrl: allImageUrls[0] || null, // first image kept as main for backward compat
        ocrRawText,
        categoryId: categoryId ? Number(categoryId) : null,
        allergens: {
          create: normalizedAllergens,
        },
        images: {
          create: allImageUrls.map((url) => ({ url })),
        },
      },
      include: {
        allergens: { include: { allergen: true } },
        category: true,
        product: true,
        submittedBy: true,
        images: true,
      },
    });

    // 🔔 Notify the user + all admins
    try {
      const admins = await prisma.user.findMany({
        where: { role: "admin" },
        select: { id: true },
      });
      const submitterName =
        submission.submittedBy?.name ||
        submission.submittedBy?.email ||
        "Un utilisateur";
      const productName = submission.name || "sans nom";

      const notifData = [
        // 1️⃣ User: confirmation their submission is pending
        {
          userId: req.user.id,
          submissionId: submission.id,
          type: "submission_pending",
          title: "Demande envoyée ⏳",
          message: `Votre produit "${productName}" est en attente de validation par un administrateur.`,
        },
        // 2️⃣ Admins: new submission to review
        ...admins.map((admin) => ({
          userId: admin.id,
          submissionId: submission.id,
          type: "new_submission",
          title: "Nouvelle soumission 📦",
          message: `${submitterName} a soumis le produit "${productName}" — en attente d'examen.`,
        })),
      ];

      await prisma.notification.createMany({ data: notifData });
    } catch (notifErr) {
      console.warn("⚠️  Notification failed:", notifErr.message);
    }

    res.status(201).json(submission);
  } catch (err) {
    next(err);
  }
};

// ===============================
// 👤 MES SUBMISSIONS
// ===============================
exports.getMine = async (req, res, next) => {
  try {
    const data = await prisma.productSubmission.findMany({
      where: { submittedById: req.user.id },
      include: {
        allergens: { include: { allergen: true } },
        category: true,
        product: true,
        images: true,
      },
      orderBy: { submittedAt: "desc" },
    });

    res.json(data);
  } catch (err) {
    next(err);
  }
};

// ===============================
// 🔍 DETAIL SUBMISSION
// ===============================
exports.getById = async (req, res, next) => {
  try {
    const submission = await prisma.productSubmission.findFirst({
      where: {
        id: Number(req.params.id),
        submittedById: req.user.id,
      },
      include: {
        allergens: { include: { allergen: true } },
        category: true,
        product: true,
        images: true,
      },
    });

    if (!submission) {
      return res.status(404).json({ error: "Introuvable" });
    }

    res.json(submission);
  } catch (err) {
    next(err);
  }
};

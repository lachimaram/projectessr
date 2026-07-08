const prisma = require("../config/prisma");
const fs = require("fs");
const fetch = require("node-fetch");
const FormData = require("form-data");
const { getSafeAlternativeProducts } = require("./alternative.controller");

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

// ============================
// 📜 HISTORY
// ============================

// GET /api/scan/history
exports.getHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userAllergens = await prisma.userAllergen.findMany({
      where: { userId },
      include: { allergen: true },
    });

    const history = await prisma.scanHistory.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            allergens: { include: { allergen: true } },
            category: true,
          },
        },
      },
      orderBy: { scannedAt: "desc" },
    });

    const latestByProduct = new Map();
    for (const entry of history) {
      if (!latestByProduct.has(entry.productId)) {
        latestByProduct.set(entry.productId, entry);
      }
    }

    const formattedHistory = Array.from(latestByProduct.values()).map(
      (entry) => {
        const unsafeAllergens = [];
        for (const ua of userAllergens) {
          const productAllergen = entry.product.allergens.find(
            (pa) => pa.allergenId === ua.allergenId,
          );
          if (productAllergen) {
            unsafeAllergens.push({ name: ua.allergen.name });
          }
        }

        return {
          ...entry,
          isSafe: unsafeAllergens.length === 0,
          unsafeAllergens,
        };
      },
    );

    res.json(formattedHistory);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/scan/history/:id
exports.deleteHistoryEntry = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    const entry = await prisma.scanHistory.findFirst({
      where: { id, userId },
    });

    if (!entry) {
      return res.status(404).json({ error: "Introuvable" });
    }

    await prisma.scanHistory.deleteMany({
      where: {
        userId,
        productId: entry.productId,
      },
    });

    res.json({ message: "Supprimé" });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/scan/history
exports.clearHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await prisma.scanHistory.deleteMany({
      where: { userId },
    });

    res.json({ deleted: result.count });
  } catch (err) {
    next(err);
  }
};

// ============================
// 🔍 SCAN BARCODE
// ============================

// POST /api/scan/barcode
exports.scan = async (req, res, next) => {
  try {
    const { barcode } = req.body;
    const userId = req.user.id;
    const barcodeCandidates = getBarcodeCandidates(barcode);

    if (barcodeCandidates.length === 0) {
      return res.status(400).json({ error: "Barcode requis" });
    }

    // Find product
    const product = await prisma.product.findFirst({
      where: {
        barcode: {
          in: barcodeCandidates,
        },
        isActive: true,
      },
      include: {
        allergens: { include: { allergen: true } },
        category: true,
      },
    });

    if (!product) {
      return res.status(404).json({ error: "Produit non trouvé" });
    }

    // Check safety
    const userAllergens = await prisma.userAllergen.findMany({
      where: { userId },
      include: { allergen: true },
    });

    let isSafe = true;
    const unsafeAllergens = [];

    for (const ua of userAllergens) {
      const productAllergen = product.allergens.find(
        (pa) => pa.allergenId === ua.allergenId,
      );
      if (productAllergen) {
        isSafe = false;
        unsafeAllergens.push({
          name: ua.allergen.name,
          severity: ua.severity,
          level: productAllergen.level,
        });
      }
    }

    const safeAlternatives = isSafe
      ? []
      : ((await getSafeAlternativeProducts(product.id, userId, 3)) ?? []);

    // Record scan once per product for rapid repeated scans
    const recentWindow = new Date(Date.now() - 15000);
    const existingRecentScan = await prisma.scanHistory.findFirst({
      where: {
        userId,
        productId: product.id,
        scannedAt: {
          gte: recentWindow,
        },
      },
      orderBy: { scannedAt: "desc" },
    });

    const scanHistory = existingRecentScan
      ? await prisma.scanHistory.update({
          where: { id: existingRecentScan.id },
          data: {
            isSafe,
            scannedAt: new Date(),
          },
        })
      : await prisma.scanHistory.create({
          data: {
            userId,
            productId: product.id,
            isSafe,
          },
        });

    res.json({
      product,
      isSafe,
      unsafeAllergens,
      safeAlternatives,
      scanHistoryId: scanHistory.id,
      scannedAt: scanHistory.scannedAt,
    });
  } catch (err) {
    next(err);
  }
};

// ============================
// 📸 OCR
// ============================

// POST /api/scan/ocr
exports.scanOCR = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image requise" });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    let ocrText = "";

    try {
      const form = new FormData();
      form.append("file", fs.createReadStream(req.file.path));
      form.append("language", "eng");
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

// ============================
// 🔥 OCR + SUBMISSION
// ============================

// POST /api/scan/ocr-submit
exports.scanOCRAndSubmit = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image requise" });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    let ocrText = "";

    try {
      const form = new FormData();
      form.append("file", fs.createReadStream(req.file.path));
      form.append("language", "eng");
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

    const extracted = parseOcr(ocrText);

    // Create submission
    const submission = await prisma.productSubmission.create({
      data: {
        submittedById: req.user.id,
        barcode: extracted.barcode || null,
        name: extracted.name,
        brand: extracted.brand,
        ingredients: extracted.ingredients,
        imageUrl,
        ocrRawText: ocrText,
        // categoryId can be set later by admin
      },
      include: {
        category: true,
      },
    });

    res.status(201).json({
      submission,
      extracted,
    });
  } catch (err) {
    next(err);
  }
};

// ============================
// 🧠 PARSE OCR
// ============================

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

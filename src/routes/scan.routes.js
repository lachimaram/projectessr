const router = require("express").Router();
const auth = require("../middleware/auth");
const upload = require("../config/upload");
const ctrl = require("../controllers/scan.controller");

// 🔍 SCAN BARCODE
router.post("/barcode", auth, ctrl.scan); // ✅ FIX

// 📸 OCR
router.post("/ocr", auth, (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: "Erreur upload: " + err.message });
    }
    next();
  });
}, ctrl.scanOCR);

// 🔥 OCR + submission
router.post("/ocr-submit", auth, (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: "Erreur upload: " + err.message });
    }
    next();
  });
}, ctrl.scanOCRAndSubmit);

// 📜 HISTORY
router.get("/history", auth, ctrl.getHistory);
router.delete("/history/:id", auth, ctrl.deleteHistoryEntry);
router.delete("/history", auth, ctrl.clearHistory);

module.exports = router;

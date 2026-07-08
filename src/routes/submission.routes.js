const router = require("express").Router();
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");
const upload = require("../config/upload");

const ctrl = require("../controllers/submission.controller");
const adminCtrl = require("../controllers/admin.controller");

// ── USER ──────────────────────────────────────────
router.post(
  "/upload-image",
  auth,
  (req, res, next) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: "Erreur upload: " + err.message });
      }
      next();
    });
  },
  ctrl.uploadImage,
);
router.post(
  "/upload-images",
  auth,
  (req, res, next) => {
    upload.array("images", 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: "Erreur upload: " + err.message });
      }
      next();
    });
  },
  ctrl.uploadImages,
);
router.post(
  "/ocr",
  auth,
  (req, res, next) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: "Erreur upload: " + err.message });
      }
      next();
    });
  },
  ctrl.ocrScan,
);
router.post("/", auth, ctrl.create);
router.get("/mine", auth, ctrl.getMine);

// ⚠️ admin routes AVANT :id
// ── ADMIN ─────────────────────────────────────────
router.get("/admin/pending", auth, isAdmin, adminCtrl.getPending);
router.get("/admin/all", auth, isAdmin, adminCtrl.getAll);
router.get("/admin/:id", auth, isAdmin, adminCtrl.getDetail);
router.put("/admin/:id/approve", auth, isAdmin, adminCtrl.approveSubmission);
router.put("/admin/:id/reject", auth, isAdmin, adminCtrl.rejectSubmission);

// 🔍 DETAIL USER (toujours en dernier)
router.get("/:id", auth, ctrl.getById);

module.exports = router;

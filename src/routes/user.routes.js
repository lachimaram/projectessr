const router = require("express").Router();
const auth = require("../middleware/auth");
const upload = require("../config/upload");
const ctrl = require("../controllers/user.controller");

router.get("/me", auth, ctrl.getMe);
router.put("/me", auth, ctrl.updateMe);
router.post(
  "/me/avatar",
  auth,
  (req, res, next) => {
    upload.single("avatar")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: "Erreur upload: " + err.message });
      }
      next();
    });
  },
  ctrl.uploadAvatar,
);
router.delete("/me", auth, ctrl.deleteMe);
router.get("/me/allergens", auth, ctrl.getAllergens);
router.post("/me/allergens", auth, ctrl.addAllergen);
router.delete("/me/allergens/:allergenId", auth, ctrl.removeAllergen);

module.exports = router;

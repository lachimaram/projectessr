const router = require("express").Router();
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");
const upload = require("../config/upload");
const ctrl = require("../controllers/product.controller");

const handleProductUpload = (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: "Erreur upload: " + err.message });
    }
    next();
  });
};

router.get("/", ctrl.getAll);
router.get("/barcode/:barcode", ctrl.getByBarcode);
router.get("/:id", ctrl.getById);
router.post("/", auth, isAdmin, handleProductUpload, ctrl.create);
router.put("/:id", auth, isAdmin, handleProductUpload, ctrl.update);
router.delete("/:id", auth, isAdmin, ctrl.remove);
router.get("/:id/allergens", ctrl.getAllergens);
router.post("/:id/allergens", auth, isAdmin, ctrl.addAllergen);
router.delete("/:id/allergens/:allergenId", auth, isAdmin, ctrl.removeAllergen);

module.exports = router;

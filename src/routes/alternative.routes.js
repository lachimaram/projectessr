const router = require("express").Router();
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");
const ctrl = require("../controllers/alternative.controller");

router.get("/product/:unsafeProductId", auth, ctrl.getForProduct);
router.get(
  "/admin/product/:unsafeProductId",
  auth,
  isAdmin,
  ctrl.getAdminForProduct,
);
router.post("/", auth, isAdmin, ctrl.create);
router.delete("/:id", auth, isAdmin, ctrl.remove);

module.exports = router;

const router = require("express").Router();
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");
const ctrl = require("../controllers/category.controller");

router.get("/", ctrl.getAll);
router.get("/:id", ctrl.getById);
router.post("/", auth, isAdmin, ctrl.create);
router.put("/:id", auth, isAdmin, ctrl.update);
router.delete("/:id", auth, isAdmin, ctrl.remove);

module.exports = router;

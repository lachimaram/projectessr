const router = require("express").Router();
const { body } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const ctrl = require("../controllers/auth.controller");

router.post(
  "/register",
  body("name").notEmpty().trim(),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 6 }),
  validate,
  ctrl.register,
);

router.post(
  "/login",
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty(),
  validate,
  ctrl.login,
);

router.post("/logout", auth, ctrl.logout);

module.exports = router;

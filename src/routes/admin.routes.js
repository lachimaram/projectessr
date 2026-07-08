const router = require("express").Router();
const admin = require("../controllers/admin.controller");
const auth = require("../middleware/auth");
const isAdmin = require("../middleware/isAdmin");

router.get("/", auth, isAdmin, (req, res) => {
  res.send("ADMIN ROUTE OK");
});

router.get("/submissions/pending", auth, isAdmin, admin.getPending);
router.get("/submissions", auth, isAdmin, admin.getAll);
router.get("/submissions/:id", auth, isAdmin, admin.getDetail);
router.get("/users", auth, isAdmin, admin.getUsers);
router.delete("/users/:id", auth, isAdmin, admin.deleteUser);
router.get("/users/:id/scans", auth, isAdmin, admin.getUserScans);
router.get("/scan-history", auth, isAdmin, admin.getScanHistory);
router.get("/activity", auth, isAdmin, admin.getSystemActivity);
router.get("/products", auth, isAdmin, admin.getProducts);

router.post("/submissions/:id/approve", auth, isAdmin, admin.approveSubmission);
router.post("/submissions/:id/reject", auth, isAdmin, admin.rejectSubmission);
router.patch("/products/:id/active", auth, isAdmin, admin.setProductActive);

module.exports = router;

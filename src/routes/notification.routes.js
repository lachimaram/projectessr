const router = require("express").Router();
const auth = require("../middleware/auth");
const ctrl = require("../controllers/notification.controller");

router.get("/", auth, ctrl.getAll);
router.get("/unread", auth, ctrl.getUnread);
router.put("/read-all", auth, ctrl.markAllRead);
router.put("/:id/read", auth, ctrl.markRead);
router.delete("/clear-all", auth, ctrl.clearAll);
router.delete("/:id", auth, ctrl.remove);

module.exports = router;

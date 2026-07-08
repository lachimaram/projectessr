const prisma = require("../config/prisma");

module.exports = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || user.role !== "admin")
      return res.status(403).json({ error: "Accès réservé aux admins" });
    next();
  } catch (err) {
    next(err);
  }
};

const prisma = require("../config/prisma");

exports.getAll = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await prisma.$transaction([
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: "desc" },
        skip,
        take: Number(limit),
        include: {
          submission: {
            select: {
              id: true,
              name: true,
              status: true,
              productId: true,
              product: { select: { id: true, name: true, barcode: true } },
            },
          },
        },
      }),
      prisma.notification.count({ where: { userId: req.user.id } }),
    ]);
    res.json({
      data,
      total,
      unreadCount: data.filter((n) => !n.isRead).length,
    });
  } catch (err) {
    next(err);
  }
};

exports.getUnread = async (req, res, next) => {
  try {
    const notifs = await prisma.notification.findMany({
      where: { userId: req.user.id, isRead: false },
      orderBy: { createdAt: "desc" },
    });
    res.json({ data: notifs, count: notifs.length });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const n = await prisma.notification.findFirst({
      where: { id: Number(req.params.id), userId: req.user.id },
    });
    if (!n) return res.status(404).json({ error: "Introuvable" });
    await prisma.notification.update({
      where: { id: n.id },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const { count } = await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ updated: count });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await prisma.notification.deleteMany({
      where: { id: Number(req.params.id), userId: req.user.id },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

exports.clearAll = async (req, res, next) => {
  try {
    const { count } = await prisma.notification.deleteMany({
      where: { userId: req.user.id },
    });
    res.json({ deleted: count });
  } catch (err) {
    next(err);
  }
};

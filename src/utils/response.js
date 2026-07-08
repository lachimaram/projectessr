exports.success = (res, data, status = 200) =>
  res.status(status).json({ success: true, data });
exports.paginated = (res, data, total, page, limit) =>
  res.json({
    success: true,
    data,
    meta: {
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / limit),
    },
  });
exports.error = (res, message, status = 400) =>
  res.status(status).json({ success: false, error: message });

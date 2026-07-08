module.exports = (err, req, res, next) => {
  console.error(err);
  if (err.code === "P2002")
    return res
      .status(409)
      .json({ error: "Valeur déjà existante", field: err.meta?.target });
  if (err.code === "P2025")
    return res.status(404).json({ error: "Enregistrement introuvable" });
  res
    .status(err.status || 500)
    .json({ error: err.message || "Erreur serveur" });
};

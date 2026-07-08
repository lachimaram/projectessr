const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

// ✅ ROUTES
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const productRoutes = require("./routes/product.routes");
const allergenRoutes = require("./routes/allergen.routes");
const categoryRoutes = require("./routes/category.routes");
const scanRoutes = require("./routes/scan.routes");
const alternativeRoutes = require("./routes/alternative.routes");
const submissionRoutes = require("./routes/submission.routes");
const notificationRoutes = require("./routes/notification.routes");
const adminRoutes = require("./routes/admin.routes"); // 🔥 AJOUT IMPORTANT

// ✅ MIDDLEWARE
const errorHandler = require("./middleware/errorHandler");

const app = express();

// 🔧 GLOBAL MIDDLEWARE
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

// 📁 STATIC FILES (images upload)
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// 🔥 API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/allergens", allergenRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/scan", scanRoutes);
app.use("/api/alternatives", alternativeRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes); // 🔥 ESSENTIEL

// ✅ HEALTH CHECK
app.get("/health", (_, res) => res.json({ status: "ok" }));

// ❌ 404
app.use((_, res) => res.status(404).json({ error: "Route not found" }));

// ❌ ERROR HANDLER
app.use(errorHandler);

module.exports = app;
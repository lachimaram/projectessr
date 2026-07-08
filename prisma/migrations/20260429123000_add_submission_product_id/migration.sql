PRAGMA foreign_keys=OFF;

CREATE TABLE "new_product_submissions" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "submitted_by" INTEGER NOT NULL,
    "reviewed_by" INTEGER,
    "category_id" INTEGER,
    "product_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "barcode" TEXT,
    "name" TEXT,
    "brand" TEXT,
    "ingredients" TEXT,
    "image_url" TEXT,
    "ocr_raw_text" TEXT,
    "rejection_reason" TEXT,
    "admin_note" TEXT,
    "submitted_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" DATETIME,
    CONSTRAINT "product_submissions_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "product_submissions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "product_submissions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "product_submissions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "new_product_submissions" (
    "id",
    "submitted_by",
    "reviewed_by",
    "category_id",
    "status",
    "barcode",
    "name",
    "brand",
    "ingredients",
    "image_url",
    "ocr_raw_text",
    "rejection_reason",
    "admin_note",
    "submitted_at",
    "reviewed_at"
)
SELECT
    "id",
    "submitted_by",
    "reviewed_by",
    "category_id",
    "status",
    "barcode",
    "name",
    "brand",
    "ingredients",
    "image_url",
    "ocr_raw_text",
    "rejection_reason",
    "admin_note",
    "submitted_at",
    "reviewed_at"
FROM "product_submissions";

DROP TABLE "product_submissions";
ALTER TABLE "new_product_submissions" RENAME TO "product_submissions";

CREATE INDEX "product_submissions_product_id_idx" ON "product_submissions"("product_id");

PRAGMA foreign_key_check;
PRAGMA foreign_keys=ON;

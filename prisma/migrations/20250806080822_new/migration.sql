/*
  Warnings:

  - You are about to drop the column `featuredImage` on the `blog` table. All the data in the column will be lost.
  - You are about to drop the column `isPublished` on the `blog` table. All the data in the column will be lost.
  - You are about to drop the column `metaDesc` on the `blog` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[coverImageId]` on the table `blog` will be added. If there are existing duplicate values, this will fail.
  - Made the column `authorId` on table `blog` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "public"."RefundRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PROCESSING', 'COMPLETED');

-- CreateEnum
CREATE TYPE "public"."RefundRequestType" AS ENUM ('REFUND', 'CANCELLATION');

-- DropIndex
DROP INDEX "public"."blog_isPublished_idx";

-- DropIndex
DROP INDEX "public"."blog_publishedAt_idx";

-- AlterTable
ALTER TABLE "public"."blog" DROP COLUMN "featuredImage",
DROP COLUMN "isPublished",
DROP COLUMN "metaDesc",
ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "coverImageId" TEXT,
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "metaDescription" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'draft',
ALTER COLUMN "authorId" SET NOT NULL;

-- CreateTable
CREATE TABLE "public"."blog_category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."blog_image" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "alt" TEXT,
    "blogId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."refund_request" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "public"."RefundRequestType" NOT NULL DEFAULT 'REFUND',
    "status" "public"."RefundRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "requestedAmount" DECIMAL(10,2) NOT NULL,
    "refundMethod" TEXT,
    "adminId" TEXT,
    "adminNotes" TEXT,
    "processedAt" TIMESTAMP(3),
    "refundedAmount" DECIMAL(10,2),
    "refundTransactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refund_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."refund_request_item" (
    "id" TEXT NOT NULL,
    "refundRequestId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "refundAmount" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "refund_request_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "blog_category_slug_key" ON "public"."blog_category"("slug");

-- CreateIndex
CREATE INDEX "blog_category_slug_idx" ON "public"."blog_category"("slug");

-- CreateIndex
CREATE INDEX "blog_category_isActive_idx" ON "public"."blog_category"("isActive");

-- CreateIndex
CREATE INDEX "blog_image_blogId_idx" ON "public"."blog_image"("blogId");

-- CreateIndex
CREATE INDEX "refund_request_orderId_idx" ON "public"."refund_request"("orderId");

-- CreateIndex
CREATE INDEX "refund_request_userId_idx" ON "public"."refund_request"("userId");

-- CreateIndex
CREATE INDEX "refund_request_status_idx" ON "public"."refund_request"("status");

-- CreateIndex
CREATE INDEX "refund_request_type_idx" ON "public"."refund_request"("type");

-- CreateIndex
CREATE INDEX "refund_request_createdAt_idx" ON "public"."refund_request"("createdAt");

-- CreateIndex
CREATE INDEX "refund_request_item_refundRequestId_idx" ON "public"."refund_request_item"("refundRequestId");

-- CreateIndex
CREATE INDEX "refund_request_item_orderItemId_idx" ON "public"."refund_request_item"("orderItemId");

-- CreateIndex
CREATE UNIQUE INDEX "blog_coverImageId_key" ON "public"."blog"("coverImageId");

-- CreateIndex
CREATE INDEX "blog_status_publishedAt_idx" ON "public"."blog"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "blog_featured_status_idx" ON "public"."blog"("featured", "status");

-- CreateIndex
CREATE INDEX "blog_authorId_idx" ON "public"."blog"("authorId");

-- CreateIndex
CREATE INDEX "blog_categoryId_idx" ON "public"."blog"("categoryId");

-- AddForeignKey
ALTER TABLE "public"."blog_image" ADD CONSTRAINT "blog_image_blogId_fkey" FOREIGN KEY ("blogId") REFERENCES "public"."blog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."blog" ADD CONSTRAINT "blog_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "public"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."blog" ADD CONSTRAINT "blog_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "public"."blog_category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."blog" ADD CONSTRAINT "blog_coverImageId_fkey" FOREIGN KEY ("coverImageId") REFERENCES "public"."blog_image"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."refund_request" ADD CONSTRAINT "refund_request_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."refund_request" ADD CONSTRAINT "refund_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."refund_request" ADD CONSTRAINT "refund_request_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."refund_request_item" ADD CONSTRAINT "refund_request_item_refundRequestId_fkey" FOREIGN KEY ("refundRequestId") REFERENCES "public"."refund_request"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."refund_request_item" ADD CONSTRAINT "refund_request_item_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "public"."order_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

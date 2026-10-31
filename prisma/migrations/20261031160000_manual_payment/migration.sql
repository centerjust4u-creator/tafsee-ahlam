-- Add manual payment methods
ALTER TYPE "PaymentProvider" ADD VALUE IF NOT EXISTS 'VODAFONE_CASH';
ALTER TYPE "PaymentProvider" ADD VALUE IF NOT EXISTS 'INSTAPAY';

-- Add payment receipt fields
ALTER TABLE "Payment"
ADD COLUMN "receiptUrl" TEXT,
ADD COLUMN "senderReference" TEXT,
ADD COLUMN "receiptUploadedAt" TIMESTAMP(3);

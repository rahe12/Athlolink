# AthloLink

AthloLink is a Next.js 14 athlete discovery and development platform. It includes public athlete pages, role based dashboards, account registration and login, scouting and academy workflows, KYC document handling, and S3 compatible media storage.

## Run locally

1. Install Node.js 18.17 or newer (Node 20 LTS recommended).
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and configure the database and storage values below.
4. Apply `athlolink_schema_v2.sql` to a new PostgreSQL database, then run `npm run migrate` for dashboard extensions.
5. Start the app with `npm run dev` and open `http://localhost:3000`.

## Run automated tests

Run `npm test` to check athlete development form validation for progress entries, injury reports, and linked resources. The tests use Node's built-in test runner and do not require a database connection.

Image uploads accept JPG, PNG, and WebP files up to 5 MB. Development can save profile images under `public/uploads` if S3 is unavailable. Production uploads require S3 or an S3 compatible bucket and a public CDN URL.

## Identity document OCR

Identity documents are OCR processed locally; no third-party OCR service receives the document. The Docker runtime installs Tesseract English data and Poppler for scanned PDFs. For local development, install Tesseract OCR and Poppler and make `tesseract` and `pdftoppm` available on `PATH`, or configure `TESSERACT_BINARY` and `PDFTOPPM_BINARY`. OCR extracted fields are encrypted at rest, and access to decrypted fields is audited. OCR assists human review and never verifies an identity by itself. Apply the latest database changes with `npm run migrate` (or `npm run migrate:dashboard` for an existing database).

## Required production configuration

- `DATABASE_URL`: PostgreSQL connection URL.
- `JWT_SECRET`: a strong, private signing secret.
- `VAULT_MASTER_KEY`: a private 256-bit key (64 hexadecimal characters recommended).
- `VAULT_BLIND_INDEX_PEPPER`: a separate private random secret for KYC deduplication.
- `S3_REGION`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` for uploaded media.
- `S3_ENDPOINT` for compatible providers such as Cloudflare R2.
- `NEXT_PUBLIC_CDN_DOMAIN` for serving public profile images and videos.

Never commit `.env.local` or expose private keys in client code. Platform administrator access must be assigned by an existing administrator; public registration cannot create administrators.

## Current integration limits

KYC upload currently encrypts and stores documents but its OCR and verification scores are placeholders. Email dispatch, payment processing, and computer vision scoring also require their external services before they can be treated as production features. See the API routes and `athlolink_schema_v2.sql` for the current data model.

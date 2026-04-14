# Simple Host

A simple file hosting app for students to upload images and videos for their web projects.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Storage**: AWS S3
- **Hosting**: Vercel

## Architecture

- `app/` — Next.js App Router pages and API routes
- `app/api/` — API routes for S3 operations (upload, list, delete)
- Files are uploaded directly to S3 via presigned URLs
- Public read access on the S3 bucket so students can use URLs directly

## Environment Variables

- `AWS_ACCESS_KEY_ID` — AWS access key
- `AWS_SECRET_ACCESS_KEY` — AWS secret key
- `AWS_REGION` — AWS region (e.g., `us-east-1`)
- `S3_BUCKET_NAME` — Name of the S3 bucket

## Commands

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — Run ESLint

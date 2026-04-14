import { NextRequest, NextResponse } from "next/server";
import { getPresignedUploadUrl, getPublicUrl, getFileCount, MAX_FILE_SIZE, MAX_FILE_COUNT } from "@/lib/s3";

export async function POST(request: NextRequest) {
  const { fileName, contentType, fileSize } = await request.json();

  if (!fileName || !contentType || !fileSize) {
    return NextResponse.json({ error: "fileName, contentType, and fileSize required" }, { status: 400 });
  }

  if (fileSize > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB.` },
      { status: 413 }
    );
  }

  const count = await getFileCount();
  if (count >= MAX_FILE_COUNT) {
    return NextResponse.json(
      { error: `Storage full. Maximum of ${MAX_FILE_COUNT} files allowed.` },
      { status: 507 }
    );
  }

  // Sanitize filename: keep extension, add timestamp to avoid collisions
  const ext = fileName.substring(fileName.lastIndexOf("."));
  const baseName = fileName
    .substring(0, fileName.lastIndexOf("."))
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const key = `${Date.now()}-${baseName}${ext}`;

  const uploadUrl = await getPresignedUploadUrl(key, contentType, fileSize);
  const publicUrl = getPublicUrl(key);

  return NextResponse.json({ uploadUrl, publicUrl, key });
}

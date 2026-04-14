import { NextRequest, NextResponse } from "next/server";
import { listFiles, deleteFile } from "@/lib/s3";

export async function GET() {
  const files = await listFiles();
  return NextResponse.json({ files });
}

export async function DELETE(request: NextRequest) {
  const { key } = await request.json();

  if (!key) {
    return NextResponse.json({ error: "key required" }, { status: 400 });
  }

  await deleteFile(key);
  return NextResponse.json({ success: true });
}

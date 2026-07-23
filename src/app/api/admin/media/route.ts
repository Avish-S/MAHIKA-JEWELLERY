import { isSupabaseAdminConfigured } from "@/lib/config";
import { getCurrentUser, isAdmin } from "@/services/auth";
import { auditCreate, db, newId } from "@/services/db";
import { NextResponse } from "next/server";

export interface MediaItem {
  id: string;
  url: string;
  name: string;
  size: number;
  contentType: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];

async function requireStaff() {
  // isAdmin() verifies the signed session cookie server-side AND the
  // email-based entitlement.
  if (!(await isAdmin())) return null;
  return getCurrentUser();
}

export async function GET() {
  if (!(await requireStaff())) {
    return NextResponse.json({ message: "Not authorised." }, { status: 403 });
  }

  const items = await db.list<MediaItem>("media");
  return NextResponse.json({
    items: items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    uploadsEnabled: isSupabaseAdminConfigured,
  });
}

/**
 * Media upload.
 *
 * Real file uploads need somewhere to put the bytes, which is Supabase Storage.
 * Until those keys exist we accept a URL instead of a file, so the library is
 * still usable — the owner can paste any CDN link and it behaves identically
 * everywhere else in the CMS.
 */
export async function POST(request: Request) {
  const user = await requireStaff();
  if (!user) {
    return NextResponse.json({ message: "Not authorised." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type") ?? "";

  // URL registration path — always available.
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as {
      url?: string;
      name?: string;
    } | null;

    const url = body?.url?.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { message: "Enter a valid http(s) image URL." },
        { status: 400 },
      );
    }

    const item: MediaItem = {
      id: newId("med"),
      url,
      name: body?.name?.trim() || url.split("/").pop()?.split("?")[0] || "image",
      size: 0,
      contentType: "image/*",
      ...auditCreate(user.id),
    };

    await db.set("media", item);
    return NextResponse.json({ item });
  }

  // File upload path — needs Supabase Storage.
  if (!isSupabaseAdminConfigured) {
    return NextResponse.json(
      {
        message:
          "File uploads need Supabase Storage. Add your Supabase keys, or paste an image URL instead.",
      },
      { status: 501 },
    );
  }

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ message: "No file received." }, { status: 400 });
  }

  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json(
      { message: `Unsupported type ${file.type}. Use JPEG, PNG, WebP, AVIF or SVG.` },
      { status: 400 },
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { message: "That file is over the 5 MB limit." },
      { status: 400 },
    );
  }

  const { supabase, SUPABASE_BUCKET } = await import("@/lib/supabase/admin");
  const storage = supabase().storage.from(SUPABASE_BUCKET);

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${Date.now()}-${safeName}`;

  const { error } = await storage.upload(
    path,
    Buffer.from(await file.arrayBuffer()),
    {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    },
  );

  if (error) {
    return NextResponse.json(
      { message: `Upload failed: ${error.message}` },
      { status: 502 },
    );
  }

  // The bucket is public-read, so this URL is stable and needs no signing.
  const { data: publicUrl } = storage.getPublicUrl(path);

  const item: MediaItem = {
    id: newId("med"),
    url: publicUrl.publicUrl,
    name: file.name,
    size: file.size,
    contentType: file.type,
    ...auditCreate(user.id),
  };

  await db.set("media", item);
  return NextResponse.json({ item });
}

export async function DELETE(request: Request) {
  const user = await requireStaff();
  if (!user) {
    return NextResponse.json({ message: "Not authorised." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ message: "Missing id." }, { status: 400 });

  // Only the database record is removed; the stored object is left alone so a
  // product still referencing the URL doesn't lose its image.
  await db.remove("media", id);
  return NextResponse.json({ ok: true });
}

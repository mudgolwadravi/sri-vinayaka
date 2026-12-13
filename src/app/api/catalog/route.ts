import { NextResponse } from "next/server";
import { getPublicCatalog } from "@/lib/data/repository";

export async function GET() {
  const catalog = await getPublicCatalog();
  return NextResponse.json(catalog);
}

import type { MetadataRoute } from "next";
import { resolveRequestLocale } from "@/lib/ai/server-bootstrap";
import { buildLocalizedManifest } from "@/lib/utils/brand-metadata";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const locale = await resolveRequestLocale();
  return buildLocalizedManifest(locale);
}

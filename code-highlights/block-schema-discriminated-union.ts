// KAYNAK: packages/core/src/models/block.ts  (@canvault/core)
// -----------------------------------------------------------------------------
// Neden önemli: Blok veri modeli Zod "discriminated union" ile TİP-ÖNCE
// tanımlanır. `z.infer` sayesinde TypeScript tipleri şemadan TÜRETİLİR — tek
// doğruluk kaynağı. İki mimari kararı da burada görünür:
//   1) Ağır medya (resim/ink) blok içinde TUTULMAZ; yalnızca `assetId` referansı
//      tutulur. Ham ink native canvas katmanında işlenir, WebView'da DEĞİL
//      (hedef: input→render < 30ms). Blok modeli hafif kalır.
//   2) Node/blueprint grafı da bir referanstır (`graphId`) — "hatırlama"
//      bağlantısı. Böylece bir blok başka bir bilgi grafiğine işaret edebilir.
// -----------------------------------------------------------------------------

import { z } from "zod";

/** Tüm blokların paylaştığı temel alanlar. Her yeni blok tipi bunu genişletir. */
export const blockBaseSchema = z.object({
  id: z.string(),
  type: z.string(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

export const textBlockSchema = blockBaseSchema.extend({
  type: z.literal("text"),
  text: z.string().default(""),
});

export const headingBlockSchema = blockBaseSchema.extend({
  type: z.literal("heading"),
  text: z.string().default(""),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
});

/** Resim referansı — ham resim değil, R2 blob'una `assetId` referansı. */
export const imageRefBlockSchema = blockBaseSchema.extend({
  type: z.literal("imageRef"),
  assetId: z.string(),
  alt: z.string().default(""),
});

/**
 * Çizim referansı — ham ink değil, ink blob'una `assetId` referansı.
 * Çizim native canvas katmanında render edilir (WebView içinde DEĞİL).
 */
export const drawingRefBlockSchema = blockBaseSchema.extend({
  type: z.literal("drawingRef"),
  assetId: z.string(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
});

/** Node/blueprint graph referansı — "hatırlama" bağlantısı. */
export const nodeGraphRefBlockSchema = blockBaseSchema.extend({
  type: z.literal("nodeGraphRef"),
  graphId: z.string(),
});

/**
 * Çekirdek blok ayrık birleşimi. `"type"` alanı ayırıcıdır: parse ederken Zod
 * doğru şemayı seçer, TypeScript de dar tipi bilir. Toolkit'ler kendi tiplerini
 * registry üzerinden ekler; bu birleşim yalnızca çekirdeği doğrular.
 */
export const blockSchema = z.discriminatedUnion("type", [
  textBlockSchema,
  headingBlockSchema,
  imageRefBlockSchema,
  drawingRefBlockSchema,
  nodeGraphRefBlockSchema,
]);

// Tip, şemadan TÜRETİLİR — elle tip yazılmaz, drift olmaz:
export type Block = z.infer<typeof blockSchema>;

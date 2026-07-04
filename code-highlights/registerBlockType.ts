// KAYNAK: packages/core/src/registry.ts  (@canvault/core)
// -----------------------------------------------------------------------------
// Neden önemli: CanVault'un tüm genişletilebilirliği tek bir noktadan akar.
// Çekirdek blok tipleri (text/heading/list...) ve her meslek toolkit'i (game-dev,
// mimar, doktor...) AYNI kaydolma yolunu kullanır: `registerBlockType()`.
// Mimari kural (DEĞİŞMEZ): önce tip + Zod şeması, sonra UI. Böylece bir toolkit
// hiçbir zaman UI'ı çekirdeğe sızdırmadan yeni bir blok/node tipi ekleyebilir.
// `packages/core` platform-agnostiktir — burada JSX/React/DOM YOKTUR.
// -----------------------------------------------------------------------------

import type { ZodTypeAny } from "zod";

export interface BlockTypeDefinition {
  /** benzersiz tip anahtarı, örn. "text" veya "gd.eventNode" */
  type: string;
  /** doğrulama şeması */
  schema: ZodTypeAny;
  /** hangi kaynak sağladı — çekirdek için "core", toolkit için toolkit id'si */
  source: string;
}

const registry = new Map<string, BlockTypeDefinition>();

export function registerBlockType(def: BlockTypeDefinition): void {
  if (registry.has(def.type)) {
    // çift kayıt = sessiz üzerine yazma yerine yüksek sesle hata:
    // iki toolkit aynı tip anahtarını isterse derleme değil çalışma anında yakalanır
    throw new Error(`Blok tipi zaten kayıtlı: ${def.type}`);
  }
  registry.set(def.type, def);
}

export function getBlockType(type: string): BlockTypeDefinition | undefined {
  return registry.get(type);
}

export function listBlockTypes(): BlockTypeDefinition[] {
  return [...registry.values()];
}

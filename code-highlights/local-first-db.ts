// KAYNAK: apps/web/src/lib/db.ts  +  apps/web/src/lib/vaultRepo.ts
// -----------------------------------------------------------------------------
// Neden önemli: CanVault "local-first". İnternet olmadan da düzenleme çalışmalı;
// bağlanınca sync olmalı (CRDT/Yjs — EPIC D — bunun ÜSTÜNE oturacak). İki karar:
//
//   1) UI Dexie'yi (IndexedDB) DOĞRUDAN çağırmaz. Her erişim `vaultRepo` sınırından
//      geçer — böylece depolama katmanı ileride backend/CRDT ile değiştirilebilir.
//   2) Şema göç (migration) versiyonlanır. v3, eski kayıtlara `order` alanını
//      GERİYE DÖNÜK doldurur — kullanıcının yerel verisi bozulmadan evrilir.
// -----------------------------------------------------------------------------

import Dexie, { type Table } from "dexie";
import type { Page } from "@canvault/core";
import type { JSONContent } from "@tiptap/react";

class VaultDB extends Dexie {
  pages!: Table<Page, string>;
  docs!: Table<{ pageId: string; doc: JSONContent; updatedAt: number }, string>;
  positions!: Table<{ pageId: string; x: number; y: number }, string>;

  constructor() {
    super("canvault");
    this.version(1).stores({ pages: "id, parentId", docs: "pageId" });
    this.version(2).stores({ pages: "id, parentId", docs: "pageId", positions: "pageId" });

    // v3: eski sayfalara `order` alanını geriye dönük doldur (sıralama için).
    // Kullanıcı verisi yerinde evrilir — yeniden kurulum / veri kaybı YOK.
    this.version(3)
      .stores({ pages: "id, parentId", docs: "pageId", positions: "pageId" })
      .upgrade(async (tx) => {
        const pages = await tx.table<Page & { order?: number }>("pages").toArray();
        const groups = new Map<string, (Page & { order?: number })[]>();
        for (const p of pages) {
          const key = p.parentId ?? "";
          (groups.get(key) ?? groups.set(key, []).get(key)!).push(p);
        }
        for (const group of groups.values()) {
          group.forEach((p, i) => { if (typeof p.order !== "number") p.order = i; });
        }
        await tx.table("pages").bulkPut(pages);
      });
  }
}

export const db = new VaultDB();

// ---- Depolama SINIRI: UI yalnızca bu repo fonksiyonlarını çağırır ------------
// (ileride Dexie yerine backend/CRDT sync buraya girer, UI değişmez)

export async function loadPages(): Promise<Page[]> {
  const pages = await db.pages.toArray();
  return pages.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Sayfayı + dokümanını + tuval konumunu ATOMİK sil (tutarlılık için tek tx). */
export async function deletePage(id: string): Promise<void> {
  await db.transaction("rw", db.pages, db.docs, db.positions, async () => {
    await db.pages.delete(id);
    await db.docs.delete(id);
    await db.positions.delete(id);
  });
}

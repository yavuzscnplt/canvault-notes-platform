# Code Highlights

Bu klasör, özel (private) CanVault kod tabanından **seçilmiş** ve kendi başına
okunabilir olacak şekilde hafifçe sadeleştirilmiş kod örnekleri içerir. Her dosyanın
başındaki yorum, **kaynak yolu** ile **neden önemli olduğunu** açıklar.

| Dosya | Konu |
|-------|------|
| [`registerBlockType.ts`](registerBlockType.ts) | Tek noktadan genişletilebilirlik — çekirdek blok tipleri ve toolkit'ler aynı kaydolma yolunu kullanır |
| [`block-schema-discriminated-union.ts`](block-schema-discriminated-union.ts) | Şema-önce veri modeli; Zod discriminated union + `z.infer` ile tip türetme; medya için referans (assetId) yaklaşımı |
| [`profession-theme-tokens.ts`](profession-theme-tokens.ts) | Platform-agnostik çekirdek (semantik token) + web'e özel `resolveTheme` (somut Tailwind) |
| [`local-first-db.ts`](local-first-db.ts) | Local-first IndexedDB (Dexie), versiyonlu migration, değiştirilebilir repo sınırı |
| [`auth-jwt-service.ts`](auth-jwt-service.ts) | bcrypt + JWT; user-enumeration önleme; ham modeli sızdırmama |
| [`zod-validation-pipe.ts`](zod-validation-pipe.ts) | Her API girdisini Zod'dan geçiren jenerik pipe; tek sözleşme (FE+BE) |

> Bu örnekler bağlamı göstermek için var; tam, çalışan kaynak özeldir.

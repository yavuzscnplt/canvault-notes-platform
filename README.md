# CanVault — Meslek-Bazlı Not Alma Platformu

> **Showcase / vitrin reposu.** Bu depo, kişisel olarak geliştirdiğim bir not alma
> platformunun **mimarisini ve seçilmiş kod örneklerini** sergiler. Çalışan ürünün
> tamamı değildir; amaç çözülen problemleri ve kod kalitesini göstermektir. Kaynak
> kodun tamamı özeldir (bkz. [LICENSE](LICENSE)).

**Stack:** TypeScript · React 19 · Vite · Tailwind v4 · Tiptap · Dexie/IndexedDB · NestJS · Prisma · PostgreSQL · Zod · JWT · pnpm + Turborepo monorepo · Vitest

---

## TL;DR (for reviewers)

Notion benzeri **blok editörü** + kalemle **çizim** + node tabanlı ("blueprint")
**hatırlama** sistemi + **her meslek için ayrı araç setleri** sunan, web/mobil/tablet
hedefli, kullanıcıların kendi toolkit'lerini bir **community marketplace**'inde
paylaşabildiği not alma uygulaması. Tek geliştirici; sıfırdan tasarlanıp kuruldu.

Bu repoda göreceğiniz şey bir "tutorial projesi" değil; **paket sınırları, şema-önce
tasarım, local-first veri, platform-agnostik çekirdek ve güvenli auth** gibi gerçek
mühendislik kararlarının nasıl uygulandığıdır.

| Ne kanıtlıyor | Nerede |
|---------------|--------|
| Tek noktadan genişletilebilirlik (çekirdek + toolkit aynı yol) | [`registerBlockType`](code-highlights/registerBlockType.ts) |
| Şema-önce veri modeli (Zod discriminated union, tip türetme) | [blok modeli](code-highlights/block-schema-discriminated-union.ts) |
| Platform-agnostik çekirdek + web'e özel tema çözümü | [meslek tema token'ları](code-highlights/profession-theme-tokens.ts) |
| Local-first depolama + versiyonlu migration + repo sınırı | [Dexie/IndexedDB](code-highlights/local-first-db.ts) |
| Güvenli auth (bcrypt + JWT, enumeration önleme, DTO sızdırmama) | [auth servisi](code-highlights/auth-jwt-service.ts) |
| Her API girdisi Zod'dan geçer (tek sözleşme = FE+BE) | [validation pipe](code-highlights/zod-validation-pipe.ts) |
| Mimari kararlar | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |

---

## Ne yapar?

- **Blok editörü** — Tiptap tabanlı zengin metin (başlık, liste, checkbox, tablo);
  içerik lossless JSON olarak saklanır. Blok tipleri şema ile tanımlıdır: `text`,
  `heading`, `list`, `checkbox`, `imageRef`, `drawingRef`, `nodeGraphRef`.
- **Sürüklenebilir not tuvali** — Notları serbestçe konumlandırılan kartlar olarak
  düzenleme; "/" slash-command menüsü ile hızlı blok ekleme.
- **Meslek-bazlı deneyim** — Mühendislik, Yapay Zeka, Mimarlık, Tasarım, Oyun
  Geliştirme, Maker gibi meslekler ve alt-dalları; her alt-dal kendi **temasıyla**
  (açık/koyu + renk ailesi) gelir. Tema, bileşene hardcode edilmez; çekirdekteki
  semantik token'dan türetilir.
- **Local-first** — İnternet olmadan da düzenleme çalışır (IndexedDB); veri erişimi
  değiştirilebilir bir repo sınırından geçer, üstüne CRDT senkron oturacak şekilde
  tasarlandı.
- **Kimlik doğrulama** — Email/şifre + JWT (bcrypt hash, user-enumeration koruması).
- **Toolkit / marketplace vizyonu** — Her meslek toolkit'i izole; blok/node tipleri
  çekirdekle aynı `registerBlockType()` yolundan kaydolur. Marketplace plugin'leri
  varsayılan sandboxed manifest; kod çalıştıran plugin ayrı izin + inceleme ister.

---

## Öne çıkan teknik problemler ve çözümleri

### 1. Genişletilebilirliği tek bir noktaya toplamak
Çekirdek blok tipleri ile her meslek toolkit'i **aynı** kaydolma yolunu kullanır:
`registerBlockType(type, schema, source)`. Kural: **önce tip + Zod şeması, sonra UI.**
Böylece bir toolkit, UI'ı çekirdeğe sızdırmadan yeni blok/node tipi ekleyebilir;
çift kayıt sessizce üzerine yazmak yerine yüksek sesle hata verir.
→ [`code-highlights/registerBlockType.ts`](code-highlights/registerBlockType.ts)

### 2. Veri modelini şemadan türetmek (tek doğruluk kaynağı)
Blok modeli Zod **discriminated union** ile tanımlanır; TypeScript tipleri `z.infer`
ile şemadan **türetilir** — elle tip yazılmaz, drift olmaz. Ağır medya (resim/ink)
blok içinde tutulmaz, yalnızca `assetId` referansı tutulur; ham ink native canvas
katmanında işlenir (hedef: input→render < 30ms).
→ [`code-highlights/block-schema-discriminated-union.ts`](code-highlights/block-schema-discriminated-union.ts)

### 3. Platform-agnostik çekirdek + web'e özel görsel katman
`packages/core` içinde **JSX/Tailwind YOK** — yalnızca semantik tema token'ları
(`mode`/`surface`/`accentFamily`). Somut Tailwind sınıflarını `packages/ui`
(`resolveTheme`) üretir; mobil ise aynı token'ları kendi renklerine eşler. Tailwind'in
statik tarama kısıtı yüzünden sınıflar literal yazılır ve eksik token **yüksek sesle
fırlatır** — yeni bir meslek alt-dalı eksik token'la eklenirse test anında kırılır.
→ [`code-highlights/profession-theme-tokens.ts`](code-highlights/profession-theme-tokens.ts)

### 4. Local-first depolama + güvenli evrilen şema
UI, IndexedDB'yi doğrudan çağırmaz; her erişim **değiştirilebilir bir repo sınırından**
geçer (ileride Dexie yerine CRDT/backend senkron girecek, UI değişmeyecek). Şema göçleri
versiyonlanır: v3 migration eski kayıtlara `order` alanını **geriye dönük** doldurur —
kullanıcının yerel verisi bozulmadan evrilir.
→ [`code-highlights/local-first-db.ts`](code-highlights/local-first-db.ts)

### 5. Güvenli kimlik doğrulama
Şifreler **bcrypt** ile hash'lenir; login hatası "kullanıcı yok" ve "şifre yanlış"
durumlarında **aynı** generic mesajı döner (user enumeration önlenir); dışarı asla ham
Prisma modeli değil, yalnızca güvenli alanlar + imzalı JWT döner.
→ [`code-highlights/auth-jwt-service.ts`](code-highlights/auth-jwt-service.ts)

### 6. Tek sözleşme: her API girdisi Zod'dan geçer
Jenerik bir NestJS pipe'ı her istek gövdesini Zod şemasından geçirir. Aynı şema hem
çalışma-anı doğrulamayı hem de DTO tipini (`z.infer`) üretir → frontend ve backend
tek sözleşmeyi paylaşır. Geçersiz girdi, hangi alanın neden reddedildiğini söyleyen
issue listesiyle 400 döner.
→ [`code-highlights/zod-validation-pipe.ts`](code-highlights/zod-validation-pipe.ts)

---

## Mimari

Monorepo (pnpm workspaces + Turborepo). Katı bir kural: **app'ler birbirine import
etmez**; paylaşılan mantık her zaman `packages/*` altında yaşar.

```
apps/
  web/     React 19 + Vite + Tailwind v4 — blok editör, tuval, sidebar, auth ekranı
  api/     NestJS + Prisma + PostgreSQL — email/şifre + JWT auth, Zod DTO
packages/
  core/    platform-agnostik: blok/sayfa şemaları, meslek kataloğu, tip registry
  ui/      tasarım sistemi: semantik tema token'ı → somut Tailwind sınıfı
```

Kısa özet için → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

Yol haritası; kalem/ink (react-native-skia), node/blueprint editörü (React Flow),
CRDT gerçek-zamanlı senkron (Yjs + Hocuspocus), meslek toolkit'leri ve Stripe Connect
tabanlı marketplace'i kapsar.

---

## Notlar

- Bu bir **vitrin**tir; ekran görüntüleri ve çalışan bir demo **talep üzerine** (ör.
  teknik mülakat) sağlanabilir.
- Kaynak kodun tamamı özeldir; tam koda erişim talep üzerine verilebilir.

---

## İletişim

**Yavuz Selim Canpolat** · [LinkedIn](https://www.linkedin.com/in/yavuz-selim-canpolat-/) · [GitHub @yavuzscnplt](https://github.com/yavuzscnplt) · yavuz7500@gmail.com

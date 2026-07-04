# Mimari

CanVault, tek geliştirici tarafından sıfırdan tasarlanıp kurulan bir monorepo'dur.
Bu belge, seçilen mimari kararların **kısa** özetidir.

## Monorepo ve paket sınırları

**pnpm workspaces + Turborepo**, her yerde TypeScript (`strict` + `noUncheckedIndexedAccess`).

```
apps/
  web/     React 19 + Vite + Tailwind v4
  api/     NestJS + Prisma + PostgreSQL
packages/
  core/    platform-agnostik tip + veri + şema (JSX/DOM YOK)
  ui/      tasarım sistemi: semantik token → somut Tailwind
```

**Değişmez kural:** app'ler birbirine **import etmez**. İki app'te ihtiyaç duyulan her
mantık `packages/*`'a taşınır. Bu, web ve (planlanan) mobil/tablet istemcilerin ortak
bir çekirdeği paylaşmasını, ama birbirine sızmamasını garanti eder.

## Çekirdeğin platform-agnostikliği

`packages/core` yalnızca **tip, veri ve Zod şeması** içerir — React, JSX, DOM ya da
Tailwind YOK. Meslek teması bile burada yalnızca **semantik** tutulur (mode / surface /
accentFamily / accent-hex). Somut sunum:

- **web** → `packages/ui`'daki `resolveTheme` semantik token'ı Tailwind sınıfına çevirir.
- **mobil** (planlı) → aynı token'ları react-native renklerine eşler.

Sonuç: yeni bir istemci eklemek çekirdeği değiştirmez.

## Şema-önce (schema-first) tasarım

Blok/sayfa veri modeli **Zod** ile tanımlanır; TypeScript tipleri `z.infer` ile
**türetilir**. Aynı şemalar:

1. Çalışma-anı doğrulama (istemci ve sunucuda),
2. Derleme-anı tip güvenliği,
3. Genişleme kaydı (`registerBlockType`) için ortak sözleşme.

Bloklar ayrık birleşim (`discriminatedUnion("type")`) ile modellenir; toolkit'ler
kendi tiplerini registry üzerinden ekler. Ağır medya (resim/ink) blok içinde değil,
`assetId` referansı olarak taşınır — model hafif kalır, ham ink native canvas
katmanında işlenir (hedef: input→render < 30ms; WebView içinde çizim render EDİLMEZ).

## Local-first veri

Web istemci **IndexedDB (Dexie)** üzerine oturur; düzenleme internetsiz de çalışır.
UI depolamayı doğrudan çağırmaz — **repo sınırından** (`vaultRepo`) geçer, böylece
depolama katmanı ileride CRDT/backend ile değiştirilebilir. Yjs (CRDT) tek gerçek
kaynak olacak şekilde tasarlandı (EPIC D); Hocuspocus + Postgres persistence bunun
üstüne oturacak. Şema göçleri versiyonlanır ve mevcut veriyi yerinde evriltir.

## Backend ve güvenlik

**NestJS + Prisma + PostgreSQL.** İlkeler:

- Her istek gövdesi bir **Zod pipe**'ından geçer; geçersizse issue listesiyle 400.
- API asla ham Prisma modeli dönmez — yalnızca DTO/şemadan geçen güvenli alanlar.
- Auth: email/şifre **bcrypt** hash + **JWT**. Login hataları generic (user
  enumeration önlenir). (Google/Apple OAuth ve workspace/rol izin modeli yol
  haritasında.)
- Hassas veri (ör. doktor toolkit'i sağlık blokları) varsayılan yerel/şifreli;
  buluta senkron **açık onay** gerektirir.

## Genişletilebilirlik ve marketplace vizyonu

Her meslek toolkit'i (`plugin-sdk/toolkits/[meslek]/`) izoledir ve birbirine bağımlı
olamaz. Blok/node tipleri çekirdekle **aynı** `registerBlockType()` yolundan kaydolur.
Marketplace plugin'leri varsayılan olarak **sandboxed JSON manifest** (Seviye 0);
serbest kod çalıştıran plugin (Seviye 1) ayrı izin + manuel inceleme gerektirir.

## Test ve kalite

Vitest ile paket-başına birim testleri (şema/model/mantık), sürüm boyunca yeşil
tutulan lint + typecheck + build. Test adları davranışı Türkçe anlatır.

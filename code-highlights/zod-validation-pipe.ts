// KAYNAK: apps/api/src/common/zod-validation.pipe.ts  +  auth.schemas.ts
// -----------------------------------------------------------------------------
// Neden önemli: Backend'e giren HER istek gövdesi bir Zod şemasından geçer.
// Aynı Zod şeması hem çalışma-anı doğrulamayı hem de derleme-anı DTO tipini
// (`z.infer`) üretir — frontend ile backend tek sözleşmeyi paylaşır, drift olmaz.
// Geçersiz girdi → issue listesiyle 400 (hangi alan neden reddedildi belli).
// -----------------------------------------------------------------------------

import { BadRequestException, PipeTransform } from "@nestjs/common";
import type { ZodSchema } from "zod";
import { z } from "zod";

/** İstek gövdesini Zod şemasından geçiren jenerik NestJS pipe'ı. */
export class ZodValidationPipe<T> implements PipeTransform {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException(
        result.error.issues.map((i) => ({ path: i.path, message: i.message })),
      );
    }
    return result.data; // buradan sonrası TİP-GÜVENLİ
  }
}

// ---- Şema = tek doğruluk kaynağı: DTO tipi ondan TÜRETİLİR ------------------

export const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(8),
});
export type RegisterDto = z.infer<typeof registerSchema>;

// Kullanımı (controller):  @UsePipes(new ZodValidationPipe(registerSchema))

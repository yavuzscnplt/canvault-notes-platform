// KAYNAK: apps/api/src/auth/auth.service.ts  (@canvault/api — NestJS)
// -----------------------------------------------------------------------------
// Neden önemli: Email/şifre + JWT kimlik doğrulama. Güvenlik ayrıntıları:
//   • Şifre asla düz metin değil — bcrypt ile hash'lenir (cost 10).
//   • Login hatası HER İKİ durumda da (kullanıcı yok / şifre yanlış) AYNI generic
//     mesajı döner → kullanıcı sıralama (user enumeration) sızıntısı engellenir.
//   • Dışarı dönen sonuç asla ham Prisma modeli değildir; yalnızca {id,email,name}.
//     (Mimari kural: API response'ları her zaman DTO/şemadan geçer, passwordHash
//      gibi alanlar SIZDIRILMAZ.)
// -----------------------------------------------------------------------------

import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import type { LoginDto, RegisterDto } from "./auth.schemas";
import type { AuthResult, AuthUser } from "./auth.types";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("Bu e-posta zaten kayıtlı");

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email, name: dto.name, passwordHash },
    });
    return this.buildResult(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    // "kullanıcı yok" ve "şifre yanlış" AYNI hatayı döner (enumeration önlenir):
    if (!user?.passwordHash) throw new UnauthorizedException("Geçersiz kimlik bilgileri");

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException("Geçersiz kimlik bilgileri");

    return this.buildResult(user);
  }

  // Ham Prisma User DÖNMEZ — yalnızca güvenli alanlar + imzalı token:
  private buildResult(user: { id: string; email: string; name: string }): AuthResult {
    const token = this.jwt.sign({ sub: user.id, email: user.email });
    return { token, user: { id: user.id, email: user.email, name: user.name } };
  }
}

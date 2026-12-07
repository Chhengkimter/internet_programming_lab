import type { JwtModuleOptions } from '@nestjs/jwt';

export function jwtOptions(env: NodeJS.ProcessEnv = process.env): JwtModuleOptions {
  const secret = env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  return {
    secret,
    signOptions: { expiresIn: '1h' },
  };
}

// backend/src/common/rbac.ts
// RBAC Unified: Role Enum + @Roles() Decorator
// Thay thế role.enum.ts + roles.decorator.ts

import { SetMetadata } from '@nestjs/common';

// ── Enum danh sách vai trò hệ thống ──────────────────────────────────────────
// RolesGuard đã normalize toUpperCase() → giá trị enum PHẢI là UPPERCASE.
export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  HR          = 'HR',
  SECURITY    = 'SECURITY',
  MANAGER     = 'MANAGER',
  EMPLOYEE    = 'EMPLOYEE',
  USER        = 'USER',
}

// ── Metadata key dùng trong RolesGuard ───────────────────────────────────────
export const ROLES_KEY = 'roles';

// ── Decorator gắn vào Controller route ───────────────────────────────────────
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

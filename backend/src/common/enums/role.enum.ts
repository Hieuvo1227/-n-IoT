// Chuẩn hóa tên vai trò - dùng enum này thay vì hardcode string ở mọi nơi.
// RolesGuard đã normalize toUpperCase() nên các giá trị này phải UPPERCASE.

export enum Role {
  SYSADMIN = 'SYSADMIN',
  HR = 'HR',
  SECURITY = 'SECURITY',
  USER = 'USER',
}

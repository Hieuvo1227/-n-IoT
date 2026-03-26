import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../rbac';
import { SettingsService } from '../../settings/settings.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private settingsService: SettingsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    const userRoleRaw = typeof user.role === 'string' ? user.role : user.role?.role_name;
    const userRoleName = (userRoleRaw || '').toUpperCase();

    // 1. Maintenance Mode Check
    try {
      const settings = await this.settingsService.getSettings();
      if (settings?.system_maintenance_mode && userRoleName !== 'SUPER_ADMIN') {
        throw new ForbiddenException('SYSTEM_UNDER_MAINTENANCE');
      }
    } catch (e: any) {
      if (e instanceof ForbiddenException) throw e;
      // If settings table not ready yet, fail-open (allow access)
      console.warn('[RolesGuard] Settings check failed, fail-open:', e?.message);
    }


    // 2. Standard Role Check
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }
    
    // Role neutralization: Case-insensitive matching
    const requiredRolesUpper = requiredRoles.map(r => r.toUpperCase());
    const isAllowed = requiredRolesUpper.includes(userRoleName);
    
    if (!isAllowed) {
       console.warn(`[RolesGuard] Blocked ${userRoleName}. Required one of: ${requiredRolesUpper.join(', ')}`);
    }

    return isAllowed;
  }
}

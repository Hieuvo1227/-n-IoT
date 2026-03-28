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
    const userRoles = Array.isArray(user.roles) 
      ? user.roles.map((r: any) => (typeof r === 'string' ? r : r.role_name).toUpperCase())
      : [((typeof user.role === 'string' ? user.role : user.role?.role_name) || '').toUpperCase()];

    // 1. Maintenance Mode Check
    try {
      const settings = await this.settingsService.getSettings();
      if (settings?.system_maintenance_mode && !userRoles.includes('SUPER_ADMIN')) {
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
    const isAllowed = requiredRolesUpper.some(r => userRoles.includes(r));
    
    console.log(`[RolesGuard Debug] User: ${user.email}, Roles: ${userRoles.join(', ')}, Required: ${requiredRolesUpper.join(', ')}, Allowed: ${isAllowed}`);
    
    if (!isAllowed) {
       console.warn(`[RolesGuard] Blocked user with roles: ${userRoles.join(', ')}. Required one of: ${requiredRolesUpper.join(', ')}`);
    }

    return isAllowed;
  }
}

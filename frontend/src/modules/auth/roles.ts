/**
 * Helper to determine the primary role from an array of roles.
 * Priority: SUPER_ADMIN > HR > SECURITY > USER
 */
export const getPrimaryRole = (roles: string[] | any): string => {
  if (!roles) return '';
  if (Array.isArray(roles)) {
    const priority = ['SUPER_ADMIN', 'HR', 'SECURITY', 'USER'];
    return priority.find(r => roles.includes(r)) || roles[0] || '';
  }
  // Fallback for legacy objects
  return typeof roles === 'object' && roles !== null ? roles.role_name : String(roles || '');
};

/**
 * Helper to get the portal prefix based on roles.
 */
export const getPortalPrefix = (roles?: string[]): string => {
  const primaryRole = getPrimaryRole(roles);
  switch (primaryRole) {
    case 'SUPER_ADMIN': return '/sysadmin';
    case 'HR': return '/hr';
    case 'SECURITY': return '/security';
    case 'USER': return '/user';
    default: return '/';
  }
};

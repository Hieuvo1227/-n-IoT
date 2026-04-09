import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  // 1. Skip paths not needing authentication
  if (
    pathname.startsWith('/_next') || 
    pathname === '/favicon.ico' || 
    pathname.startsWith('/api') ||
    pathname === '/403' ||
    pathname === '/access-request'
  ) {
    return NextResponse.next();
  }

  // 2. Handle unauthorized users
  if (!token) {
    if (pathname === '/login') {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 3. RBAC Logic
  try {
    const decoded: any = decodeJwt(token);
    const roles: string[] = decoded.roles || [];

    // 1. Handle root or login redirection
    if (pathname === '/login' || pathname === '/') {
      const priorityOrder = ['SUPER_ADMIN', 'HR', 'SECURITY', 'USER', 'EMPLOYEE'];
      const primaryRole = priorityOrder.find(r => roles.includes(r));

      if (primaryRole) {
        let targetPath = '/';
        if (primaryRole === 'SUPER_ADMIN') targetPath = '/sysadmin/dashboard';
        else if (primaryRole === 'HR') targetPath = '/hr/dashboard';
        else if (primaryRole === 'SECURITY') targetPath = '/security/live-monitor';
        else targetPath = '/user/dashboard';

        if (pathname !== targetPath) {
          return NextResponse.redirect(new URL(targetPath, request.url));
        }
      }
    }
 // Role-based Path Enforcement
    if (pathname.startsWith('/sysadmin') && !roles.includes('SUPER_ADMIN')) {
      return NextResponse.redirect(new URL('/403', request.url));
    }
    
    if (pathname.startsWith('/hr') && !roles.includes('HR') && !roles.includes('SUPER_ADMIN')) {
      return NextResponse.redirect(new URL('/403', request.url));
    }

    if (pathname.startsWith('/security') && !roles.includes('SECURITY') && !roles.includes('SUPER_ADMIN')) {
      return NextResponse.redirect(new URL('/403', request.url));
    }

    const allRoles = ['SUPER_ADMIN', 'HR', 'SECURITY', 'USER', 'EMPLOYEE'];
    if (pathname.startsWith('/user') && !roles.some(r => allRoles.includes(r))) {
      return NextResponse.redirect(new URL('/403', request.url));
    }

  } catch (error) {
    // Malformed token
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('token');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/', 
    '/login', 
    '/sysadmin/:path*', 
    '/hr/:path*', 
    '/security/:path*', 
    '/user/:path*',
    '/403'
  ],
};

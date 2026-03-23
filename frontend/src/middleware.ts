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
    const role = decoded.role;

    // Prevent recursive login loop
    if (pathname === '/login' || pathname === '/') {
      const dashboardMap: Record<string, string> = {
        'SUPER_ADMIN': '/sysadmin/dashboard',
        'HR': '/hr/dashboard',
        'SECURITY': '/security/live-monitor',
        'USER': '/user/dashboard'
      };
      
      const targetPath = dashboardMap[role];
      if (targetPath) {
        return NextResponse.redirect(new URL(targetPath, request.url));
      }
      
      // If role is unknown, treat as unauthorized and clear session
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('token');
      return response;
    }

    // Role-based Path Enforcement
    if (pathname.startsWith('/sysadmin') && role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/403', request.url));
    }
    
    // SuperAdmin can access HR and Security but not vice versa
    if (pathname.startsWith('/hr') && role !== 'HR' && role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/403', request.url));
    }

    if (pathname.startsWith('/security') && role !== 'SECURITY' && role !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL('/403', request.url));
    }

    const allRoles = ['SUPER_ADMIN', 'HR', 'SECURITY', 'USER'];
    if (pathname.startsWith('/user') && !allRoles.includes(role)) {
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

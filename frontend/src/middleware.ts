import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decodeJwt } from 'jose';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  // 1. Các đường dẫn không cần token
  if (pathname.startsWith('/_next') || pathname === '/favicon.ico' || pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // 2. Nếu không có token và không phải login page
  if (!token) {
    if (pathname === '/login') {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 3. Nếu có token
  try {
    const decoded: any = decodeJwt(token);
    const role = decoded.role;

    // Nếu đã đăng nhập mà cố vào login -> redirect về dashboard
    if (pathname === '/login') {
      if (role === 'ADMIN') return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      if (role === 'SECURITY') return NextResponse.redirect(new URL('/security/live-monitor', request.url));
      return NextResponse.redirect(new URL('/', request.url));
    }

    // Redirect root URL
    if (pathname === '/') {
      if (role === 'ADMIN') return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      if (role === 'SECURITY') return NextResponse.redirect(new URL('/security/live-monitor', request.url));
    }

    // RBAC: Chặn ADMIN path
    if (pathname.startsWith('/admin') && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

    // RBAC: Chặn SECURITY path
    if (pathname.startsWith('/security') && role !== 'SECURITY' && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

  } catch (error) {
    // Token không hợp lệ
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('token');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/admin/:path*', '/security/:path*', '/dashboard/:path*', '/live-monitor/:path*'],
};

import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

function getRoleDashboardPath(role?: string | null, approvalStatus?: string | null): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'mechanic') {
    return approvalStatus === 'approved' ? '/mechanic/dashboard' : '/login/mechanic?pending=1';
  }
  if (role === 'customer') return '/customer/dashboard';
  return '/select-role';
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(rawToken);

  const pathname = request.nextUrl.pathname;

  const isCustomerRoute =
    pathname.startsWith('/customer') || pathname.startsWith('/dashboard/customer');
  const isMechanicRoute =
    pathname.startsWith('/mechanic') || pathname.startsWith('/dashboard/mechanic');
  const isAdminRoute =
    pathname.startsWith('/admin') || pathname.startsWith('/dashboard/admin');
  const isSharedAuthedRoute =
    pathname.startsWith('/job-cards') ||
    pathname.startsWith('/messages') ||
    pathname === '/notifications';
  const isAuthPage =
    pathname.startsWith('/login/') ||
    pathname.startsWith('/register/') ||
    pathname === '/auth/customer' ||
    pathname === '/auth/mechanic' ||
    pathname === '/auth/admin';

  if (!session) {
    if (isCustomerRoute || isMechanicRoute || isAdminRoute || isSharedAuthedRoute) {
      let loginTarget = '/select-role';
      if (isCustomerRoute) loginTarget = '/login/customer';
      else if (isMechanicRoute) loginTarget = '/login/mechanic';
      else if (isAdminRoute) loginTarget = '/login/admin';

      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = loginTarget;
      redirectUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  const role = session.role;
  const approvalStatus = session.approval_status;
  const isActive = session.is_active !== false;

  if ((isCustomerRoute || isMechanicRoute || isAdminRoute || isSharedAuthedRoute) && (!role || !isActive)) {
    const target = request.nextUrl.clone();
    target.pathname = '/select-role';
    return NextResponse.redirect(target);
  }

  if (isCustomerRoute && role !== 'customer') {
    const target = request.nextUrl.clone();
    target.pathname = getRoleDashboardPath(role, approvalStatus);
    target.search = '';
    return NextResponse.redirect(target);
  }

  if (isMechanicRoute && (role !== 'mechanic' || approvalStatus !== 'approved')) {
    const target = request.nextUrl.clone();
    if (role === 'mechanic') {
      target.pathname = '/login/mechanic';
      target.search = '?pending=1';
    } else {
      target.pathname = getRoleDashboardPath(role, approvalStatus);
      target.search = '';
    }
    return NextResponse.redirect(target);
  }

  if (isAdminRoute && role !== 'admin') {
    const target = request.nextUrl.clone();
    target.pathname = getRoleDashboardPath(role, approvalStatus);
    target.search = '';
    return NextResponse.redirect(target);
  }

  if (isSharedAuthedRoute && role === 'mechanic' && approvalStatus !== 'approved') {
    const target = request.nextUrl.clone();
    target.pathname = '/login/mechanic';
    target.search = '?pending=1';
    return NextResponse.redirect(target);
  }

  if (isAuthPage && role && isActive) {
    const isApprovedMechanic = role === 'mechanic' && approvalStatus === 'approved';
    const matchesCustomer =
      (pathname === '/login/customer' ||
        pathname === '/register/customer' ||
        pathname === '/auth/customer') &&
      role === 'customer';
    const matchesMechanic =
      (pathname === '/login/mechanic' ||
        pathname === '/register/mechanic' ||
        pathname === '/auth/mechanic') &&
      isApprovedMechanic;
    const matchesAdmin =
      (pathname === '/login/admin' || pathname === '/auth/admin') && role === 'admin';

    if (matchesCustomer || matchesMechanic || matchesAdmin) {
      const target = request.nextUrl.clone();
      target.pathname = getRoleDashboardPath(role, approvalStatus);
      target.search = '';
      return NextResponse.redirect(target);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|uploads|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

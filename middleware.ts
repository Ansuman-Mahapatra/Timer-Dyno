import { withAuth } from 'next-auth/middleware';

/**
 * Protects all routes except /login and NextAuth API routes.
 * Unauthenticated users are automatically redirected to /login.
 */
export default withAuth({
  pages: {
    signIn: '/login',
  },
});

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *  - /login              (the login page)
     *  - /api/auth/*         (NextAuth internal routes)
     *  - /_next/static       (Next.js static assets)
     *  - /_next/image        (Next.js image optimisation)
     *  - /favicon.ico        (browser favicon)
     *  - static file exts    (images, fonts, etc.)
     */
    '/((?!login|api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|otf|mp3|mp4|webm)).*)',
  ],
};

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthStore } from '../../core/auth.store';

/**
 * HTTP Interceptor to automatically add Authorization header with JWT token
 * to all outgoing requests (except auth endpoints)
 * 
 * A 401 response is passed to the caller. Sessions are not refreshed automatically.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  
  // Get token from store, fallback to localStorage if not available yet
  let token = authStore.accessToken();
  if (!token) {
    token = localStorage.getItem('auth_token');
  }

  // Skip adding token for auth endpoints
  const isAuthEndpoint = req.url.includes('/auth/login') ||
                         req.url.includes('/auth/register');

  // Clone request with Authorization header if token exists
  const authReq = token && !isAuthEndpoint
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  // Send request and handle 401 errors
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isAuthEndpoint) {
        console.warn('401 Unauthorized - Token may be invalid or expired');
      }

      // For all errors, just throw them (don't force logout)
      return throwError(() => error);
    })
  );
};

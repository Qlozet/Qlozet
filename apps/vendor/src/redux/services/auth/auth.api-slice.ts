// Authentication API Service - RTK Query
// Handles all authentication-related API operations

import { baseAPI } from '@/redux/api/base-api';
import { currentRef } from '@/lib/ref';

// Types
export interface LoginRequest {
  businessEmail: string;
  password: string;
  rememberMe?: boolean;
}

// Unified interface for sign-in (covers both email formats)
export interface SignInRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponseBusiness {
  _id: string;
  business_name: string;
  business_logo_url?: string | null;
  status?: string;
  role: string;
  role_id: string;
  is_owner: boolean;
}

export interface LoginResponseActiveBusiness {
  _id: string;
  business_name: string;
  role: string;
  is_owner: boolean;
}

export interface LoginResponse {
  message?: string;
  data: {
    user: {
      _id: string;
      full_name?: string;
      name?: string;
      email: string;
      type?: string;
      role?: 'vendor' | 'admin' | 'customer';
      profileImage?: string;
      phone?: string;
      status?: string;
      isEmailVerified?: boolean;
      isActive?: boolean;
      must_change_password?: boolean;
      lastLogin?: string;
      createdAt?: string;
    };
    token: {
      access_token: string;
      refresh_token: string;
    };
    businesses?: LoginResponseBusiness[];
    active_business?: LoginResponseActiveBusiness;
    must_change_password?: boolean;
  };
}

export interface SwitchBusinessRequest {
  business_id: string;
}

export interface SwitchBusinessResponse {
  message?: string;
  data: {
    token: {
      access_token: string;
      refresh_token: string;
    };
    active_business: LoginResponseActiveBusiness;
  };
}

export interface RegisterRequest {
  business_name: string;
  personal_name: string;
  personal_email: string;
  personal_phone_number: string;
  password: string;
}

export interface ForgotPasswordRequest {
  businessEmail?: string;
  email?: string;
}

export interface ResetPasswordRequest {
  email: string;
  /** 6-digit code emailed to the user. */
  code: string;
  password: string;
  /** Checked client-side only — the backend takes email + code + newPassword. */
  confirmPassword: string;
}

export interface VerifyResetCodeRequest {
  email: string;
  code: string;
}

export interface RegisterResponse {
  data: {
    user: {
      _id: string;
      name: string;
      email: string;
      role: string;
      isEmailVerified: boolean;
    };
    message: string;
  };
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateProfileRequest {
  name?: string;
  phone?: string;
  businessName?: string;
  businessType?: string;
  profileImage?: string;
}

export interface VerifyEmailRequest {
  token: string;
  /** The email the code was sent to; the backend needs it with a 6-digit code. */
  email?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// API Slice
export const authApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // Unified Login (handles both email formats)
    signIn: builder.mutation<LoginResponse, SignInRequest>({
      query: ({ email, password }) => ({
        url: '/auth/login/vendor',
        method: 'POST',
        body: {
          email: email,
          password: password,
          // ...(credentials.rememberMe && { rememberMe: credentials.rememberMe }),
        },
      }),
      invalidatesTags: ['Auth'],
    }),

    // Legacy Login (keeping for backward compatibility)
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/vendor/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth'],
    }),

    // Register
    register: builder.mutation<RegisterResponse, RegisterRequest>({
      query: (userData) => ({
        url: '/auth/register/vendor',
        method: 'POST',
        // The influencer link they came in on, if any (lib/ref.ts).
        body: { ...userData, ref: currentRef() },
      }),
    }),

    // Forgot Password (vendor endpoint)
    forgotPassword: builder.mutation<
      { message: string; success?: boolean },
      ForgotPasswordRequest
    >({
      query: (data) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: {
          email: data.businessEmail || data.email,
        },
      }),
    }),

    // Verify the emailed reset code (does not consume it) — gates the
    // create-new-password screen.
    verifyResetCode: builder.mutation<
      { valid: boolean; message: string },
      VerifyResetCodeRequest
    >({
      query: (data) => ({
        url: '/auth/verify-reset-code',
        method: 'POST',
        body: { email: data.email, code: data.code },
      }),
    }),

    // Reset Password (vendor endpoint) — code-based.
    resetPassword: builder.mutation<
      { message: string; success?: boolean },
      ResetPasswordRequest
    >({
      query: (data) => ({
        url: '/auth/reset-password',
        method: 'POST',
        // PasswordResetDto is { email, code, newPassword }.
        body: {
          email: data.email,
          code: data.code,
          newPassword: data.password,
        },
      }),
    }),

    // Logout
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({
        url: '/vendor/logout',
        method: 'POST',
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),

    // General Forgot Password (fallback endpoint)
    forgotPasswordGeneral: builder.mutation<
      { message: string },
      ForgotPasswordRequest
    >({
      query: (data) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: {
          email: data.email || data.businessEmail,
        },
      }),
    }),

    // General Reset Password (fallback endpoint)
    resetPasswordGeneral: builder.mutation<
      { message: string },
      ResetPasswordRequest
    >({
      query: (data) => ({
        url: '/auth/reset-password',
        method: 'POST',
        // Same DTO as above: { email, code, newPassword }.
        body: {
          email: data.email,
          code: data.code,
          newPassword: data.password,
        },
      }),
    }),

    // Change Password
    changePassword: builder.mutation<
      { message: string },
      ChangePasswordRequest
    >({
      // ChangePasswordDto is { current_password, new_password }; the old
      // camelCase body failed validation every time.
      query: (data) => ({
        url: '/auth/change-password',
        method: 'POST',
        body: {
          current_password: data.currentPassword,
          new_password: data.newPassword,
        },
      }),
      invalidatesTags: ['Profile'],
    }),

    // Verify Email (backend expects the token in the request body)
    verifyEmail: builder.mutation<{ message: string }, VerifyEmailRequest>({
      query: ({ token, email }) => ({
        url: '/auth/verify-email',
        method: 'POST',
        body: email ? { token, email } : { token },
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),

    // Resend Verification Email
    resendVerificationEmail: builder.mutation<
      { message: string },
      { email: string }
    >({
      query: (data) => ({
        url: '/auth/resend-verification',
        method: 'POST',
        body: data,
      }),
    }),

    // Refresh Token
    refreshToken: builder.mutation<LoginResponse, RefreshTokenRequest>({
      query: (data) => ({
        url: '/auth/refresh',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Auth'],
    }),

    // Get Current User Profile (backend: GET /users/me)
    getProfile: builder.query<{ data: LoginResponse['data']['user'] }, void>({
      query: () => ({
        url: '/users/me',
      }),
      providesTags: ['Profile'],
    }),

    // Update Profile (backend: PATCH /users/me/profile)
    updateProfile: builder.mutation<
      { data: LoginResponse['data']['user'] },
      UpdateProfileRequest
    >({
      query: (data) => ({
        url: '/users/me/profile',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Profile'],
    }),

    // NOTE: POST /uploads/profile is owned by uploads.api-slice
    // (`uploadProfileImage`, which takes a File and builds the FormData).
    // Declaring it here too collided on the endpoint name.

    // Delete Account (backend: DELETE /users/delete)
    deleteAccount: builder.mutation<{ message: string }, { password: string }>({
      query: (data) => ({
        url: '/users/delete',
        method: 'DELETE',
        body: data,
      }),
      invalidatesTags: ['Auth', 'Profile'],
    }),

    // Check Email Availability
    checkEmailAvailability: builder.query<{ available: boolean }, string>({
      query: (email) => `/auth/check-email?email=${encodeURIComponent(email)}`,
    }),

    // Get Two-Factor Authentication Settings
    getTwoFactorSettings: builder.query<
      {
        data: {
          isEnabled: boolean;
          backupCodes?: string[];
        };
      },
      void
    >({
      query: () => ({
        url: '/auth/2fa/settings',
      }),
      providesTags: ['Profile'],
    }),

    // Enable Two-Factor Authentication
    enableTwoFactor: builder.mutation<
      {
        data: {
          qrCode: string;
          secret: string;
          backupCodes: string[];
        };
      },
      void
    >({
      query: () => ({
        url: '/auth/2fa/enable',
        method: 'POST',
      }),
      invalidatesTags: ['Profile'],
    }),

    // Verify Two-Factor Authentication Setup
    verifyTwoFactorSetup: builder.mutation<
      { message: string },
      { code: string }
    >({
      query: (data) => ({
        url: '/auth/2fa/verify-setup',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Profile'],
    }),

    // Disable Two-Factor Authentication
    disableTwoFactor: builder.mutation<
      { message: string },
      { password: string }
    >({
      query: (data) => ({
        url: '/auth/2fa/disable',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Profile'],
    }),

    // Open a store this login owns (from the store menu)
    newStore: builder.mutation<
      {
        message: string;
        data: { business: { _id: string; business_name: string } };
      },
      { business_name: string }
    >({
      query: (body) => ({
        url: '/auth/new-store',
        method: 'POST',
        body,
      }),
    }),

    // Switch Business (multi-business users)
    switchBusiness: builder.mutation<
      SwitchBusinessResponse,
      SwitchBusinessRequest
    >({
      query: (body) => ({
        url: '/auth/switch-business',
        method: 'POST',
        body,
      }),
    }),
  }),
});

// Export hooks
export const {
  useNewStoreMutation,
  useSignInMutation,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
  useForgotPasswordGeneralMutation,
  useResetPasswordGeneralMutation,
  useChangePasswordMutation,
  useVerifyEmailMutation,
  useResendVerificationEmailMutation,
  useRefreshTokenMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useDeleteAccountMutation,
  useCheckEmailAvailabilityQuery,
  useGetTwoFactorSettingsQuery,
  useEnableTwoFactorMutation,
  useVerifyTwoFactorSetupMutation,
  useDisableTwoFactorMutation,
  useSwitchBusinessMutation,
} = authApiSlice;

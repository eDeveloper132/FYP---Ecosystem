import { SAASIFY_ROLES } from '../types/saasify.types.js';
import type { SaasifyUserRole } from '../models/saasify/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  issues?: Record<string, string[]>;
}

export function validateSaasifySignup(body: unknown): ValidationResult<{
  email: string;
  password: string;
  name: string;
  role: SaasifyUserRole;
}> {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const issues: Record<string, string[]> = {};

  if (!isValidEmail(input.email)) {
    issues.email = ['Valid email address is required'];
  }
  if (typeof input.password !== 'string' || input.password.length < 8) {
    issues.password = ['Password must be at least 8 characters'];
  }
  if (typeof input.name !== 'string' || input.name.trim().length < 2) {
    issues.name = ['Name must be at least 2 characters'];
  }
  if (input.role !== undefined && (typeof input.role !== 'string' || !SAASIFY_ROLES.includes(input.role as SaasifyUserRole))) {
    issues.role = [`Role must be one of: ${SAASIFY_ROLES.join(', ')}`];
  }

  if (Object.keys(issues).length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    data: {
      email: (input.email as string).trim().toLowerCase(),
      password: input.password as string,
      name: (input.name as string).trim(),
      role: (input.role as SaasifyUserRole | undefined) || 'user'
    }
  };
}

export function validateSaasifyLogin(body: unknown): ValidationResult<{
  email: string;
  password: string;
}> {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const issues: Record<string, string[]> = {};

  if (!isValidEmail(input.email)) {
    issues.email = ['Valid email address is required'];
  }
  if (typeof input.password !== 'string' || input.password.length < 8) {
    issues.password = ['Password must be at least 8 characters'];
  }

  if (Object.keys(issues).length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    data: {
      email: (input.email as string).trim().toLowerCase(),
      password: input.password as string
    }
  };
}

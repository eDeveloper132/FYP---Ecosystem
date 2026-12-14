import type { Request } from 'express';

export const PROCUREMENT_ROLES = {
  Admin: 5150,
  Editor: 1984,
  User: 2001,
  Company: 1892,
  Supplier: 1738,
  Employee: 1776
} as const;

export type ProcurementRoleName = keyof typeof PROCUREMENT_ROLES;
export type ProcurementRoleCode = (typeof PROCUREMENT_ROLES)[ProcurementRoleName];

export interface ProcurementAccessPayload {
  UserInfo: {
    username: string;
    roles: number[];
    companyname: string;
  };
  scope: 'procurement-access';
  iat: number;
  exp: number;
}

export interface ProcurementRefreshPayload {
  username: string;
  scope: 'procurement-refresh';
  iat: number;
  exp: number;
}

export interface ProcurementAuthRequest extends Request {
  procurementUser?: string | undefined;
  procurementRoles?: number[] | undefined;
  procurementCompany?: string | undefined;
}

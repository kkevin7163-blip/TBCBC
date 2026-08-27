import { UserRole } from '@/types';


export interface RoleConfig {
  key: UserRole;
  label: string;
  description: string;
  color: string;
  icon: string;
  permissions: Permission[];
  dashboardTitle: string;
}

export type Permission =
  | 'view-books'
  | 'buy-books'
  | 'manage-books'
  | 'manage-club-books'
  | 'view-borrow-requests'
  | 'manage-borrow-requests'
  | 'view-announcements'
  | 'create-announcements'
  | 'view-swap'
  | 'manage-swap'
  | 'chat'
  | 'view-orders'
  | 'manage-orders'
  | 'view-events'
  | 'manage-events'
  | 'view-shipments'
  | 'manage-shipments'
  | 'view-finance'
  | 'manage-finance'
  | 'view-supplier-orders'
  | 'manage-supplier-orders'
  | 'view-inventory'
  | 'manage-inventory'
  | 'view-users'
  | 'manage-users'
  | 'view-reports'
  | 'print-reports';

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  customer: {
    key: 'customer',
    label: 'Customer (Member)',
    description: 'Book club member — browse, buy, swap, and chat',
    color: '#1B4332',
    icon: 'book-open',
    permissions: [
      'view-books',
      'buy-books',
      'view-announcements',
      'view-swap',
      'manage-swap',
      'chat',
      'view-orders',
      'view-events',
    ],
    dashboardTitle: 'Member Home',
  },
  admin: {
    key: 'admin',
    label: 'Administrator',
    description: 'Full oversight of all modules and database',
    color: '#C0392B',
    icon: 'shield',
    permissions: [
      'view-books',
      'manage-books',
      'manage-club-books',
      'view-borrow-requests',
      'manage-borrow-requests',
      'view-announcements',
      'create-announcements',
      'chat',
      'view-orders',
      'manage-orders',
      'view-users',
      'manage-users',
      'view-events',
      'manage-events',
      'view-reports',
      'print-reports',
      'view-finance',
      'view-inventory',
      'view-supplier-orders',
      'view-shipments',
    ],
    dashboardTitle: 'Admin Dashboard',
  },
  manager: {
    key: 'manager',
    label: 'Manager',
    description: 'Manages meetup venues, events, and shipment tracking',
    color: '#2980B9',
    icon: 'calendar',
    permissions: [
      'view-books',
      'view-announcements',
      'chat',
      'view-orders',
      'view-events',
      'manage-events',
      'view-shipments',
      'manage-shipments',
      'manage-swap',
      'view-reports',
      'print-reports',
    ],
    dashboardTitle: 'Manager Dashboard',
  },
  finance: {
    key: 'finance',
    label: 'Finance Manager',
    description: 'Tracks club finances and book order payments',
    color: '#8E44AD',
    icon: 'dollar-sign',
    permissions: [
      'view-books',
      'view-announcements',
      'chat',
      'view-orders',
      'manage-orders',
      'view-finance',
      'manage-finance',
      'view-reports',
      'print-reports',
      'view-supplier-orders',
      'manage-supplier-orders',
    ],
    dashboardTitle: 'Finance Dashboard',
  },
  supplier: {
    key: 'supplier',
    label: 'Supplier',
    description: 'Manages book orders from the bookclub',
    color: '#E67E22',
    icon: 'truck',
    permissions: [
      'view-books',
      'view-announcements',
      'chat',
      'view-supplier-orders',
      'manage-supplier-orders',
      'view-reports',
    ],
    dashboardTitle: 'Supplier Dashboard',
  },
  inventory: {
    key: 'inventory',
    label: 'Inventory Manager',
    description: 'Updates and maintains available club book stock',
    color: '#16A085',
    icon: 'package',
    permissions: [
      'view-books',
      'manage-books',
      'manage-club-books',
      'view-borrow-requests',
      'manage-borrow-requests',
      'view-announcements',
      'chat',
      'view-inventory',
      'manage-inventory',
      'view-supplier-orders',
      'manage-supplier-orders',
      'view-reports',
      'print-reports',
    ],
    dashboardTitle: 'Inventory Dashboard',
  },
  driver: {
    key: 'driver',
    label: 'Driver',
    description: 'Delivers orders — marks shipments as delivered',
    color: '#D35400',
    icon: 'truck',
    permissions: [
      'view-books',
      'view-announcements',
      'chat',
      'view-shipments',
      'manage-shipments',
    ],
    dashboardTitle: 'Driver Dashboard',
  },
  librarian: {
    key: 'librarian',
    label: 'Librarian',
    description: 'In charge of updating borrowable club booklist & approving member borrow requests',
    color: '#0E7490',
    icon: 'book-open',
    permissions: [
      'view-books',
      'manage-books',
      'manage-club-books',
      'view-borrow-requests',
      'manage-borrow-requests',
      'view-announcements',
      'chat',
      'view-reports',
      'print-reports',
    ],
    dashboardTitle: 'Librarian Dashboard',
  },
};

export const ROLE_LIST: RoleConfig[] = [
  ROLE_CONFIGS.customer,
  ROLE_CONFIGS.admin,
  ROLE_CONFIGS.librarian,
  ROLE_CONFIGS.manager,
  ROLE_CONFIGS.finance,
  ROLE_CONFIGS.supplier,
  ROLE_CONFIGS.inventory,
  ROLE_CONFIGS.driver,
];

export function hasPermission(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_CONFIGS[role]?.permissions.includes(permission) ?? false;
}

export function getRoleConfig(role: UserRole | undefined): RoleConfig | undefined {
  if (!role) return undefined;
  return ROLE_CONFIGS[role];
}

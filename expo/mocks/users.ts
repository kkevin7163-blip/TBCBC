import { User } from '@/types';

export const defaultUsers: User[] = [
  {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@tbc.com',
    role: 'admin',
    joinedDate: '2025-01-15T00:00:00.000Z',
    booksRead: 24,
    booksPurchased: 12,
    department: 'Administration',
  },
  {
    id: 'member-1',
    name: 'Reader',
    email: 'reader@tbc.com',
    role: 'customer',
    joinedDate: '2025-06-01T00:00:00.000Z',
    booksRead: 8,
    booksPurchased: 5,
  },
  {
    id: 'member-2',
    name: 'Sarah Wairimu',
    email: 'sarah@tbc.com',
    role: 'customer',
    joinedDate: '2025-08-10T00:00:00.000Z',
    booksRead: 15,
    booksPurchased: 7,
  },
  {
    id: 'member-3',
    name: 'James Mwangi',
    email: 'james@tbc.com',
    role: 'customer',
    joinedDate: '2025-09-20T00:00:00.000Z',
    booksRead: 5,
    booksPurchased: 3,
  },
  {
    id: 'member-4',
    name: 'Maya Patel',
    email: 'maya@tbc.com',
    role: 'customer',
    joinedDate: '2025-11-05T00:00:00.000Z',
    booksRead: 11,
    booksPurchased: 4,
  },
  {
    id: 'manager-1',
    name: 'Marcus Bell',
    email: 'manager@tbc.com',
    role: 'manager',
    joinedDate: '2025-02-10T00:00:00.000Z',
    booksRead: 18,
    booksPurchased: 6,
    department: 'Events & Logistics',
  },
  {
    id: 'finance-1',
    name: 'Elena Rodriguez',
    email: 'finance@tbc.com',
    role: 'finance',
    joinedDate: '2025-03-05T00:00:00.000Z',
    booksRead: 9,
    booksPurchased: 2,
    department: 'Finance',
  },
  {
    id: 'supplier-1',
    name: 'Greenleaf Books Co.',
    email: 'supplier@tbc.com',
    role: 'supplier',
    joinedDate: '2025-01-20T00:00:00.000Z',
    booksRead: 0,
    booksPurchased: 0,
    department: 'Supplier',
  },
  {
    id: 'inventory-1',
    name: 'David Park',
    email: 'inventory@tbc.com',
    role: 'inventory',
    joinedDate: '2025-04-12T00:00:00.000Z',
    booksRead: 12,
    booksPurchased: 8,
    department: 'Inventory',
  },
  {
    id: 'driver-1',
    name: 'John Driver',
    email: 'driver@tbc.com',
    role: 'driver',
    joinedDate: '2025-05-15T00:00:00.000Z',
    booksRead: 2,
    booksPurchased: 1,
    department: 'Logistics',
  },
  {
    id: 'librarian-1',
    name: 'Clara Muthoni',
    email: 'librarian@tbc.com',
    role: 'librarian',
    joinedDate: '2025-03-10T00:00:00.000Z',
    booksRead: 52,
    booksPurchased: 18,
    department: 'Library Services',
  },
];

export const DEFAULT_PASSWORD = 'password123';
export const ADMIN_PASSWORD = 'admin123';

export function authenticateUser(email: string, password: string): User | null {
  const user = defaultUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return null;
  if (user.role === 'admin' && password === ADMIN_PASSWORD) return user;
  if (user.role !== 'admin' && password === DEFAULT_PASSWORD) return user;
  return null;
}

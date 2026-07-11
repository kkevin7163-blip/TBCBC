export type UserRole =
  | 'customer'
  | 'admin'
  | 'manager'
  | 'finance'
  | 'supplier'
  | 'inventory'
  | 'driver';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  joinedDate: string;
  booksRead: number;
  booksPurchased: number;
  phone?: string;
  department?: string;
  isSuspended?: boolean;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  price: number;
  cost: number;
  coverImage: string;
  description: string;
  genre: string;
  rating: number;
  pages: number;
  publishedYear: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBookOfMonth?: boolean;
  stock: number;
  minStock: number;
  supplierId?: string;
  isbn?: string;
  isBorrowable?: boolean;
}

export interface CartItem {
  book: Book;
  quantity: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  category: 'event' | 'pick' | 'general' | 'discussion';
  imageUrl?: string;
  authorId?: string;
  authorName?: string;
}

export type BookCondition = 'new' | 'like-new' | 'good' | 'fair';

export interface MyBook {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  genre: string;
  condition: BookCondition;
  availableForSwap: boolean;
  ownerId: string;
}

export type SwapStatus = 'available' | 'pending' | 'swapped';
export type SwapRequestStatus = 'pending' | 'accepted' | 'declined';

export interface SwapListing {
  id: string;
  book: MyBook;
  ownerId: string;
  ownerName: string;
  description: string;
  lookingFor: string;
  status: SwapStatus;
  createdAt: string;
}

export interface SwapRequest {
  id: string;
  listingId: string;
  requesterId: string;
  requesterName: string;
  offeredBookTitle: string;
  message: string;
  status: SwapRequestStatus;
  createdAt: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantNames: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export interface OrderItem {
  bookId: string;
  bookTitle: string;
  bookCover: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  userId: string;
  userName: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  shippingAddress?: string;
  disputed?: boolean;
  disputeReason?: string;
}

export interface MeetupEvent {
  id: string;
  title: string;
  description: string;
  venue: string;
  address: string;
  date: string;
  time: string;
  capacity: number;
  registeredCount: number;
  category: 'discussion' | 'author-qa' | 'social' | 'workshop';
  imageUrl?: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  organizerId?: string;
}

export type ShipmentStatus = 'processing' | 'packed' | 'in-transit' | 'out-for-delivery' | 'delivered';

export interface Shipment {
  id: string;
  orderId: string;
  trackingNumber: string;
  carrier: string;
  status: ShipmentStatus;
  estimatedDelivery: string;
  shippedDate?: string;
  deliveredDate?: string;
  destination: string;
  items: OrderItem[];
  driverId?: string;
  driverName?: string;
}

export type TransactionType = 'revenue' | 'expense' | 'refund' | 'supplier-payment';
export type TransactionCategory = 'book-sales' | 'inventory-purchase' | 'shipping' | 'venue-rental' | 'marketing' | 'salaries' | 'refund' | 'other';

export interface FinancialTransaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  amount: number;
  date: string;
  orderId?: string;
  supplierId?: string;
  status: 'pending' | 'completed';
}

export interface SupplierOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  status: 'requested' | 'confirmed' | 'shipped' | 'received';
  createdAt: string;
  expectedDelivery?: string;
}

export interface InventoryRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  currentStock: number;
  minStock: number;
  lastUpdated: string;
  updatedById: string;
  updatedByName: string;
  location: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
}

export interface BorrowRequest {
  id: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  userId: string;
  userName: string;
  status: 'pending' | 'approved' | 'rejected' | 'returned';
  requestDate: string;
  dueDate?: string;
}
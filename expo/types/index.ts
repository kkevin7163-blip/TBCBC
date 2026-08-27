export type UserRole =
  | 'customer'
  | 'admin'
  | 'manager'
  | 'finance'
  | 'supplier'
  | 'inventory'
  | 'driver'
  | 'librarian';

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
  isApproved?: boolean;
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
export type PaymentStatus = 'unpaid' | 'pending-confirmation' | 'paid' | 'refunded';
export type DisputeResolution = 'in-favor' | 'against' | null;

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
  disputeResolution?: DisputeResolution;
  disputeResolvedAt?: string;
  clientConfirmed?: boolean;
  clientConfirmedAt?: string;
  // Payment details submitted by the customer
  paymentMethod?: 'mpesa' | 'card';
  mpesaCode?: string;        // 11-char MPESA transaction code
  cardLast4?: string;        // last 4 digits of card for display only
  paymentRejected?: boolean;
  paymentRejectionReason?: string;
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
  /** Original price suggested by inventory manager */
  suggestedUnitCost: number;
  /** Agreed unit cost (set/confirmed by supplier, then confirmed by inventory manager) */
  unitCost: number;
  totalCost: number;
  /**
   * requested        — inventory manager placed the order
   * accepted         — supplier accepted the order (may have adjusted price)
   * price-confirmed  — inventory manager confirmed the agreed price
   * shipped          — supplier has shipped the goods
   * received         — inventory manager marked as received, stock updated
   * payment-pending  — finance manager has paid supplier (awaiting supplier confirmation)
   * payment-confirmed — supplier confirmed receipt of payment
   */
  status:
    | 'requested'
    | 'accepted'
    | 'price-confirmed'
    | 'shipped'
    | 'received'
    | 'payment-pending'
    | 'payment-confirmed';
  createdAt: string;
  expectedDelivery?: string;
  supplierAccepted?: boolean;
  managerConfirmed?: boolean;
  receivedAt?: string;
  paymentTransactionId?: string;
  paymentConfirmedAt?: string;
  /** Payment method used by finance manager to pay supplier */
  supplierPaymentMethod?: 'mpesa' | 'bank';
  /** M-Pesa transaction code recorded by finance manager */
  supplierMpesaCode?: string;
  /** Bank payment details recorded by finance manager */
  supplierBankDetails?: string;
  notes?: string;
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
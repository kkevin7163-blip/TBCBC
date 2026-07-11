import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import {
  MyBook,
  SwapListing,
  SwapRequest,
  Conversation,
  ChatMessage,
  Announcement,
  SwapRequestStatus,
  MeetupEvent,
  Shipment,
  ShipmentStatus,
  FinancialTransaction,
  SupplierOrder,
  InventoryRecord,
  Book,
  BorrowRequest,
} from '@/types';
import { initialMyBooks, initialSwapListings, initialSwapRequests } from '@/mocks/swaps';
import { initialConversations, initialMessages } from '@/mocks/conversations';
import { announcements as defaultAnnouncements } from '@/mocks/announcements';
import { initialEvents } from '@/mocks/events';
import { initialShipments } from '@/mocks/shipments';
import { initialTransactions } from '@/mocks/finance';
import { initialSupplierOrders } from '@/mocks/supplierOrders';
import { books as defaultBooks } from '@/mocks/books';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_MY_BOOKS = 'tbc_my_books';
const STORAGE_SWAPS = 'tbc_swaps';
const STORAGE_SWAP_REQUESTS = 'tbc_swap_requests';
const STORAGE_CONVERSATIONS = 'tbc_conversations';
const STORAGE_MESSAGES = 'tbc_messages';
const STORAGE_ANNOUNCEMENTS = 'tbc_announcements';
const STORAGE_EVENTS = 'tbc_events';
const STORAGE_SHIPMENTS = 'tbc_shipments';
const STORAGE_TRANSACTIONS = 'tbc_transactions';
const STORAGE_SUPPLIER_ORDERS = 'tbc_supplier_orders';
const STORAGE_INVENTORY = 'tbc_inventory';
const STORAGE_CATALOG = 'tbc_catalog';
const STORAGE_BORROW_REQUESTS = 'tbc_borrow_requests';
const STORAGE_PROCESSED_ORDERS = 'tbc_processed_orders';

function getInventoryFromBooks(catalog: Book[]): InventoryRecord[] {
  return catalog.map((b, idx) => ({
    id: `inv-${b.id}`,
    bookId: b.id,
    bookTitle: b.title,
    bookCover: b.coverImage,
    currentStock: b.stock,
    minStock: b.minStock,
    lastUpdated: new Date().toISOString(),
    updatedById: 'inventory-1',
    updatedByName: 'David Park',
    location: 'Warehouse A — Shelf ' + String.fromCharCode(65 + (idx % 26)),
    status: b.stock === 0 ? 'out-of-stock' as const : b.stock <= b.minStock ? 'low-stock' as const : 'in-stock' as const,
  }));
}

export const [AppProvider, useApp] = createContextHook(() => {
  const { orders } = useAuth();
  const [myBooks, setMyBooks] = useState<MyBook[]>([]);
  const [swapListings, setSwapListings] = useState<SwapListing[]>([]);
  const [swapRequests, setSwapRequests] = useState<SwapRequest[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [announcementsList, setAnnouncementsList] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<MeetupEvent[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [supplierOrders, setSupplierOrders] = useState<SupplierOrder[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [catalog, setCatalog] = useState<Book[]>([]);
  const [borrowRequests, setBorrowRequests] = useState<BorrowRequest[]>([]);
  const [processedOrders, setProcessedOrders] = useState<string[]>([]);

  const dataQuery = useQuery({
    queryKey: ['app-data'],
    queryFn: async () => {
      const [
        storedBooks,
        storedSwaps,
        storedRequests,
        storedConvs,
        storedMsgs,
        storedAnnouncements,
        storedEvents,
        storedShipments,
        storedTransactions,
        storedSupplierOrders,
        storedInventory,
        storedCatalog,
        storedBorrowRequests,
        storedProcessedOrders,
      ] = await Promise.all([
        AsyncStorage.getItem(STORAGE_MY_BOOKS),
        AsyncStorage.getItem(STORAGE_SWAPS),
        AsyncStorage.getItem(STORAGE_SWAP_REQUESTS),
        AsyncStorage.getItem(STORAGE_CONVERSATIONS),
        AsyncStorage.getItem(STORAGE_MESSAGES),
        AsyncStorage.getItem(STORAGE_ANNOUNCEMENTS),
        AsyncStorage.getItem(STORAGE_EVENTS),
        AsyncStorage.getItem(STORAGE_SHIPMENTS),
        AsyncStorage.getItem(STORAGE_TRANSACTIONS),
        AsyncStorage.getItem(STORAGE_SUPPLIER_ORDERS),
        AsyncStorage.getItem(STORAGE_INVENTORY),
        AsyncStorage.getItem(STORAGE_CATALOG),
        AsyncStorage.getItem(STORAGE_BORROW_REQUESTS),
        AsyncStorage.getItem(STORAGE_PROCESSED_ORDERS),
      ]);

      const loadedCatalog: Book[] = storedCatalog ? JSON.parse(storedCatalog) : defaultBooks;

      // Migrate Swaps
      let parsedSwaps = storedSwaps ? JSON.parse(storedSwaps) : initialSwapListings;
      parsedSwaps = parsedSwaps.map((s: any) => {
        if (s.ownerName === 'Sarah Chen') return { ...s, ownerName: 'Sarah Wairimu' };
        if (s.ownerName === 'James Wilson') return { ...s, ownerName: 'James Mwangi' };
        return s;
      });
      await AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(parsedSwaps));

      // Migrate Conversations
      let parsedConvs = storedConvs ? JSON.parse(storedConvs) : initialConversations;
      parsedConvs = parsedConvs.map((c: any) => {
        const participantNames = c.participantNames.map((name: string) => {
          if (name === 'Sarah Chen') return 'Sarah Wairimu';
          if (name === 'James Wilson') return 'James Mwangi';
          return name;
        });
        return { ...c, participantNames };
      });
      await AsyncStorage.setItem(STORAGE_CONVERSATIONS, JSON.stringify(parsedConvs));

      // Migrate Messages
      let parsedMsgs = storedMsgs ? JSON.parse(storedMsgs) : initialMessages;
      parsedMsgs = parsedMsgs.map((m: any) => {
        if (m.senderName === 'Sarah Chen') return { ...m, senderName: 'Sarah Wairimu' };
        if (m.senderName === 'James Wilson') return { ...m, senderName: 'James Mwangi' };
        return m;
      });
      await AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(parsedMsgs));

      return {
        myBooks: storedBooks ? JSON.parse(storedBooks) : initialMyBooks,
        swapListings: parsedSwaps,
        swapRequests: storedRequests ? JSON.parse(storedRequests) : initialSwapRequests,
        conversations: parsedConvs,
        messages: parsedMsgs,
        announcements: storedAnnouncements ? JSON.parse(storedAnnouncements) : defaultAnnouncements,
        events: storedEvents ? JSON.parse(storedEvents) : initialEvents,
        shipments: storedShipments ? JSON.parse(storedShipments) : initialShipments,
        transactions: storedTransactions ? JSON.parse(storedTransactions) : initialTransactions,
        supplierOrders: storedSupplierOrders ? JSON.parse(storedSupplierOrders) : initialSupplierOrders,
        inventory: storedInventory ? JSON.parse(storedInventory) : getInventoryFromBooks(loadedCatalog),
        catalog: loadedCatalog,
        borrowRequests: storedBorrowRequests ? JSON.parse(storedBorrowRequests) : [],
        processedOrders: storedProcessedOrders ? JSON.parse(storedProcessedOrders) : [],
      };
    },
  });

  useEffect(() => {
    if (dataQuery.data) {
      setMyBooks(dataQuery.data.myBooks);
      setSwapListings(dataQuery.data.swapListings);
      setSwapRequests(dataQuery.data.swapRequests);
      setConversations(dataQuery.data.conversations);
      setMessages(dataQuery.data.messages);
      setAnnouncementsList(dataQuery.data.announcements);
      setEvents(dataQuery.data.events);
      setShipments(dataQuery.data.shipments);
      setTransactions(dataQuery.data.transactions);
      setSupplierOrders(dataQuery.data.supplierOrders);
      setInventory(dataQuery.data.inventory);
      setCatalog(dataQuery.data.catalog);
      setBorrowRequests(dataQuery.data.borrowRequests);
      setProcessedOrders(dataQuery.data.processedOrders);
    }
  }, [dataQuery.data]);

  // ── My Books ──────────────────────────────────────────────
  const addMyBook = useCallback((book: MyBook) => {
    setMyBooks(prev => {
      const updated = [...prev, book];
      AsyncStorage.setItem(STORAGE_MY_BOOKS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeMyBook = useCallback((bookId: string) => {
    setMyBooks(prev => {
      const updated = prev.filter(b => b.id !== bookId);
      AsyncStorage.setItem(STORAGE_MY_BOOKS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const toggleSwapAvailability = useCallback((bookId: string) => {
    setMyBooks(prev => {
      const updated = prev.map(b =>
        b.id === bookId ? { ...b, availableForSwap: !b.availableForSwap } : b
      );
      AsyncStorage.setItem(STORAGE_MY_BOOKS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Swap Listings ────────────────────────────────────────
  const addSwapListing = useCallback((listing: SwapListing) => {
    setSwapListings(prev => {
      const updated = [listing, ...prev];
      AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeSwapListing = useCallback((listingId: string) => {
    setSwapListings(prev => {
      const updated = prev.filter(l => l.id !== listingId);
      AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const addSwapRequest = useCallback((request: SwapRequest) => {
    setSwapRequests(prev => {
      const updated = [request, ...prev];
      AsyncStorage.setItem(STORAGE_SWAP_REQUESTS, JSON.stringify(updated));
      return updated;
    });

    setSwapListings(prev => {
      const updated = prev.map(l =>
        l.id === request.listingId ? { ...l, status: 'pending' as const } : l
      );
      AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateSwapRequestStatus = useCallback((requestId: string, status: SwapRequestStatus) => {
    setSwapRequests(prev => {
      const updated = prev.map(r => r.id === requestId ? { ...r, status } : r);
      AsyncStorage.setItem(STORAGE_SWAP_REQUESTS, JSON.stringify(updated));

      if (status === 'accepted') {
        const req = updated.find(r => r.id === requestId);
        if (req) {
          setSwapListings(prevListings => {
            const updatedListings = prevListings.map(l =>
              l.id === req.listingId ? { ...l, status: 'swapped' as const } : l
            );
            AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(updatedListings));
            return updatedListings;
          });
        }
      } else if (status === 'declined') {
        const req = updated.find(r => r.id === requestId);
        if (req) {
          const otherPending = updated.filter(
            r => r.listingId === req.listingId && r.id !== requestId && r.status === 'pending'
          );
          if (otherPending.length === 0) {
            setSwapListings(prevListings => {
              const updatedListings = prevListings.map(l =>
                l.id === req.listingId ? { ...l, status: 'available' as const } : l
              );
              AsyncStorage.setItem(STORAGE_SWAPS, JSON.stringify(updatedListings));
              return updatedListings;
            });
          }
        }
      }

      return updated;
    });
  }, []);

  // ── Chat ─────────────────────────────────────────────────
  const sendMessage = useCallback((conversationId: string, senderId: string, senderName: string, text: string) => {
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId,
      senderName,
      text,
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => {
      const updated = [...prev, newMessage];
      AsyncStorage.setItem(STORAGE_MESSAGES, JSON.stringify(updated));
      return updated;
    });

    setConversations(prev => {
      const updated = prev.map(c =>
        c.id === conversationId
          ? { ...c, lastMessage: text, lastMessageAt: newMessage.createdAt }
          : c
      );
      AsyncStorage.setItem(STORAGE_CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const startConversation = useCallback((
    currentUserId: string,
    currentUserName: string,
    otherUserId: string,
    otherUserName: string,
  ): string => {
    const existing = conversations.find(c =>
      c.participantIds.includes(currentUserId) && c.participantIds.includes(otherUserId)
    );
    if (existing) return existing.id;

    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      participantIds: [currentUserId, otherUserId],
      participantNames: [currentUserName, otherUserName],
      lastMessage: '',
      lastMessageAt: new Date().toISOString(),
      unreadCount: 0,
    };

    setConversations(prev => {
      const updated = [newConv, ...prev];
      AsyncStorage.setItem(STORAGE_CONVERSATIONS, JSON.stringify(updated));
      return updated;
    });

    return newConv.id;
  }, [conversations]);

  // ── Announcements ─────────────────────────────────────────
  const addAnnouncement = useCallback((announcement: Announcement) => {
    setAnnouncementsList(prev => {
      const updated = [announcement, ...prev];
      AsyncStorage.setItem(STORAGE_ANNOUNCEMENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeAnnouncement = useCallback((announcementId: string) => {
    setAnnouncementsList(prev => {
      const updated = prev.filter(a => a.id !== announcementId);
      AsyncStorage.setItem(STORAGE_ANNOUNCEMENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Events ───────────────────────────────────────────────
  const addEvent = useCallback((event: MeetupEvent) => {
    setEvents(prev => {
      const updated = [event, ...prev];
      AsyncStorage.setItem(STORAGE_EVENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeEvent = useCallback((eventId: string) => {
    setEvents(prev => {
      const updated = prev.filter(e => e.id !== eventId);
      AsyncStorage.setItem(STORAGE_EVENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Shipments ────────────────────────────────────────────
  const updateShipmentStatus = useCallback((shipmentId: string, status: ShipmentStatus) => {
    setShipments(prev => {
      const updated = prev.map(s => {
        if (s.id !== shipmentId) return s;
        const updates: Partial<Shipment> = { status };
        if (status === 'delivered') updates.deliveredDate = new Date().toISOString();
        if (status === 'in-transit' && !s.shippedDate) updates.shippedDate = new Date().toISOString();
        return { ...s, ...updates };
      });
      AsyncStorage.setItem(STORAGE_SHIPMENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const assignShipmentDriver = useCallback((shipmentId: string, driverId: string, driverName: string) => {
    setShipments(prev => {
      const updated = prev.map(s => {
        if (s.id !== shipmentId) return s;
        return { ...s, driverId, driverName, carrier: driverName };
      });
      AsyncStorage.setItem(STORAGE_SHIPMENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  /** Called when an order's paymentStatus becomes 'paid'. Creates a shipment automatically. */
  const createShipmentForOrder = useCallback((orderId: string, orderItems: import('@/types').OrderItem[], destination: string) => {
    setShipments(prev => {
      const alreadyExists = prev.some(s => s.orderId === orderId);
      if (alreadyExists) return prev;
      const newShipment: Shipment = {
        id: `ship-${Date.now()}`,
        orderId,
        trackingNumber: `TBC${Date.now().toString().slice(-8)}`,
        carrier: 'TBC Delivery',
        status: 'processing',
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        destination: destination || 'Nairobi City Center Club Hub',
        items: orderItems,
      };
      const updated = [newShipment, ...prev];
      AsyncStorage.setItem(STORAGE_SHIPMENTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Automatically create shipments when customer orders change paymentStatus to 'paid'
  useEffect(() => {
    if (!orders || orders.length === 0) return;
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');
    paidOrders.forEach(order => {
      createShipmentForOrder(order.id, order.items, order.shippingAddress || 'Nairobi City Center Club Hub');
    });
  }, [orders, createShipmentForOrder]);

  // Automatically deduct stock when customer orders are placed (created)
  useEffect(() => {
    if (!orders || orders.length === 0 || catalog.length === 0) return;

    const unprocessed = orders.filter(o => !processedOrders.includes(o.id));
    if (unprocessed.length === 0) return;

    setCatalog(prevCatalog => {
      const nextCatalog = prevCatalog.map(book => {
        let totalDeduction = 0;
        unprocessed.forEach(order => {
          order.items.forEach(item => {
            if (item.bookId === book.id) {
              totalDeduction += item.quantity;
            }
          });
        });
        return totalDeduction > 0 ? { ...book, stock: Math.max(0, book.stock - totalDeduction) } : book;
      });
      AsyncStorage.setItem(STORAGE_CATALOG, JSON.stringify(nextCatalog));
      return nextCatalog;
    });

    setInventory(prevInventory => {
      const nextInventory = prevInventory.map(inv => {
        let totalDeduction = 0;
        let lastOrderUser = 'System';
        let lastOrderUserId = 'system';
        unprocessed.forEach(order => {
          order.items.forEach(item => {
            if (item.bookId === inv.bookId) {
              totalDeduction += item.quantity;
              lastOrderUser = order.userName;
              lastOrderUserId = order.userId;
            }
          });
        });
        if (totalDeduction > 0) {
          const nextStock = Math.max(0, inv.currentStock - totalDeduction);
          const status = nextStock === 0 ? 'out-of-stock' as const : nextStock <= inv.minStock ? 'low-stock' as const : 'in-stock' as const;
          return {
            ...inv,
            currentStock: nextStock,
            lastUpdated: new Date().toISOString(),
            updatedById: lastOrderUserId,
            updatedByName: lastOrderUser,
            status,
          };
        }
        return inv;
      });
      AsyncStorage.setItem(STORAGE_INVENTORY, JSON.stringify(nextInventory));
      return nextInventory;
    });

    const nextProcessed = [...processedOrders, ...unprocessed.map(o => o.id)];
    setProcessedOrders(nextProcessed);
    AsyncStorage.setItem(STORAGE_PROCESSED_ORDERS, JSON.stringify(nextProcessed));

  }, [orders, processedOrders, catalog.length]);

  // ── Transactions ─────────────────────────────────────────
  const addTransaction = useCallback((txn: FinancialTransaction) => {
    setTransactions(prev => {
      const updated = [txn, ...prev];
      AsyncStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateTransactionStatus = useCallback((txnId: string, status: 'pending' | 'completed') => {
    setTransactions(prev => {
      const updated = prev.map(t => t.id === txnId ? { ...t, status } : t);
      AsyncStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Supplier Orders ──────────────────────────────────────
  const addSupplierOrder = useCallback((order: SupplierOrder) => {
    setSupplierOrders(prev => {
      const updated = [order, ...prev];
      AsyncStorage.setItem(STORAGE_SUPPLIER_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateSupplierOrderStatus = useCallback((orderId: string, status: SupplierOrder['status']) => {
    setSupplierOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? { ...o, status } : o);
      AsyncStorage.setItem(STORAGE_SUPPLIER_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Inventory ────────────────────────────────────────────
  const updateInventoryStock = useCallback((bookId: string, newStock: number, updatedById: string, updatedByName: string) => {
    setInventory(prev => {
      const updated = prev.map(inv => {
        if (inv.bookId !== bookId) return inv;
        const status = newStock === 0 ? 'out-of-stock' as const : newStock <= inv.minStock ? 'low-stock' as const : 'in-stock' as const;
        return {
          ...inv,
          currentStock: newStock,
          lastUpdated: new Date().toISOString(),
          updatedById,
          updatedByName,
          status,
        };
      });
      AsyncStorage.setItem(STORAGE_INVENTORY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Book Catalog ─────────────────────────────────────────
  const addBookToCatalog = useCallback((book: Book) => {
    setCatalog(prev => {
      const updated = [book, ...prev];
      AsyncStorage.setItem(STORAGE_CATALOG, JSON.stringify(updated));
      return updated;
    });
    // Also add to inventory
    setInventory(prev => {
      const newRecord: InventoryRecord = {
        id: `inv-${book.id}`,
        bookId: book.id,
        bookTitle: book.title,
        bookCover: book.coverImage,
        currentStock: book.stock,
        minStock: book.minStock,
        lastUpdated: new Date().toISOString(),
        updatedById: 'inventory-1',
        updatedByName: 'Inventory Manager',
        location: 'Warehouse A — New',
        status: book.stock === 0 ? 'out-of-stock' : book.stock <= book.minStock ? 'low-stock' : 'in-stock',
      };
      const updated = [newRecord, ...prev];
      AsyncStorage.setItem(STORAGE_INVENTORY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateBookInCatalog = useCallback((bookId: string, updates: Partial<Book>) => {
    setCatalog(prev => {
      const updated = prev.map(b => b.id === bookId ? { ...b, ...updates } : b);
      AsyncStorage.setItem(STORAGE_CATALOG, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeBookFromCatalog = useCallback((bookId: string) => {
    setCatalog(prev => {
      const updated = prev.filter(b => b.id !== bookId);
      AsyncStorage.setItem(STORAGE_CATALOG, JSON.stringify(updated));
      return updated;
    });
    setInventory(prev => {
      const updated = prev.filter(inv => inv.bookId !== bookId);
      AsyncStorage.setItem(STORAGE_INVENTORY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Borrow Requests ──────────────────────────────────────
  const addBorrowRequest = useCallback((request: BorrowRequest) => {
    setBorrowRequests(prev => {
      const updated = [request, ...prev];
      AsyncStorage.setItem(STORAGE_BORROW_REQUESTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updateBorrowRequestStatus = useCallback((requestId: string, status: BorrowRequest['status'], dueDate?: string) => {
    setBorrowRequests(prev => {
      const updated = prev.map(r =>
        r.id === requestId ? { ...r, status, ...(dueDate ? { dueDate } : {}) } : r
      );
      AsyncStorage.setItem(STORAGE_BORROW_REQUESTS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Derived helpers ──────────────────────────────────────
  const getConversationMessages = useCallback((conversationId: string) => {
    return messages.filter(m => m.conversationId === conversationId);
  }, [messages]);

  const getSwapRequestsForListing = useCallback((listingId: string) => {
    return swapRequests.filter(r => r.listingId === listingId);
  }, [swapRequests]);

  const getUserBooks = useCallback((userId: string) => {
    return myBooks.filter(b => b.ownerId === userId);
  }, [myBooks]);

  const getBorrowableBooks = useCallback(() => {
    return catalog.filter(b => b.isBorrowable);
  }, [catalog]);

  return {
    myBooks,
    swapListings,
    swapRequests,
    conversations,
    messages,
    announcements: announcementsList,
    events,
    shipments,
    transactions,
    supplierOrders,
    inventory,
    catalog,
    borrowRequests,
    isDataLoading: dataQuery.isLoading,
    addMyBook,
    removeMyBook,
    toggleSwapAvailability,
    addSwapListing,
    removeSwapListing,
    addSwapRequest,
    updateSwapRequestStatus,
    sendMessage,
    startConversation,
    getConversationMessages,
    getSwapRequestsForListing,
    getUserBooks,
    addAnnouncement,
    removeAnnouncement,
    addEvent,
    removeEvent,
    updateShipmentStatus,
    assignShipmentDriver,
    createShipmentForOrder,
    addTransaction,
    updateTransactionStatus,
    addSupplierOrder,
    updateSupplierOrderStatus,
    updateInventoryStock,
    addBookToCatalog,
    updateBookInCatalog,
    removeBookFromCatalog,
    addBorrowRequest,
    updateBorrowRequestStatus,
    getBorrowableBooks,
  };
});

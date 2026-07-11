import React, { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { User, UserRole, CartItem, Book, OrderItem, Order } from '@/types';
import { authenticateUser, defaultUsers } from '@/mocks/users';
import { hasPermission, Permission, getRoleConfig } from '@/config/roles';
import { Alert } from 'react-native';

const STORAGE_KEY_USER = 'tbc_user';
const STORAGE_KEY_CART = 'tbc_cart';
const STORAGE_KEY_PURCHASED = 'tbc_purchased';
const STORAGE_KEY_ORDERS = 'tbc_orders';
const STORAGE_KEY_USERS = 'tbc_all_users';

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [purchasedBookIds, setPurchasedBookIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Load system-wide static data on mount
  useEffect(() => {
    const loadSystemData = async () => {
      try {
        const [storedUser, storedOrders, storedUsers] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_USER),
          AsyncStorage.getItem(STORAGE_KEY_ORDERS),
          AsyncStorage.getItem(STORAGE_KEY_USERS),
        ]);
        if (storedOrders) setOrders(JSON.parse(storedOrders));

        // Load & Migrate Users List
        let parsedUsers = storedUsers ? JSON.parse(storedUsers) : defaultUsers;
        parsedUsers = parsedUsers.map((u: any) => {
          if (u.name === 'Sarah Chen') return { ...u, name: 'Sarah Wairimu' };
          if (u.name === 'James Wilson') return { ...u, name: 'James Mwangi' };
          return u;
        });
        setAllUsers(parsedUsers);
        await AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(parsedUsers));

        // Load & Migrate Current User
        if (storedUser) {
          let parsedUser = JSON.parse(storedUser);
          if (parsedUser.name === 'Sarah Chen') parsedUser.name = 'Sarah Wairimu';
          if (parsedUser.name === 'James Wilson') parsedUser.name = 'James Mwangi';
          setUser(parsedUser);
          await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(parsedUser));
        }
      } catch (e) {
        console.log('Error loading system data:', e);
      } finally {
        setIsLoading(false);
      }
    };
    loadSystemData();
  }, []);

  // Load user-specific data (cart, purchases) when user session changes
  useEffect(() => {
    const loadUserData = async () => {
      if (!user) {
        setCart([]);
        setPurchasedBookIds([]);
        return;
      }
      try {
        const [storedCart, storedPurchased] = await Promise.all([
          AsyncStorage.getItem(`tbc_cart_${user.id}`),
          AsyncStorage.getItem(`tbc_purchased_${user.id}`),
        ]);
        setCart(storedCart ? JSON.parse(storedCart) : []);
        setPurchasedBookIds(storedPurchased ? JSON.parse(storedPurchased) : []);
      } catch (e) {
        console.log('Error loading user-specific data:', e);
      }
    };
    loadUserData();
  }, [user?.id]);

  // Monitor active session suspension status
  useEffect(() => {
    if (user && allUsers.length > 0) {
      const currentUser = allUsers.find(u => u.id === user.id);
      if (currentUser?.isSuspended) {
        setUser(null);
        AsyncStorage.removeItem(STORAGE_KEY_USER);
        Alert.alert('Account Suspended', 'Your account has been suspended by the administrator.');
      }
    }
  }, [user, allUsers]);

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const targetUser = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (targetUser?.isSuspended) {
        throw new Error('Your account has been suspended. Please contact admin.');
      }
      const authenticatedUser = authenticateUser(email, password);
      if (!authenticatedUser) {
        throw new Error('Invalid email or password');
      }
      // Merge with the dynamic state (role changes, suspension status)
      const finalUser = targetUser ? { ...authenticatedUser, role: targetUser.role, isSuspended: targetUser.isSuspended } : authenticatedUser;
      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(finalUser));
      return finalUser;
    },
    onSuccess: (data) => {
      setUser(data);
    },
  });

  const signupMutation = useMutation({
    mutationFn: async ({ email, name, password }: { email: string; name: string; password: string }) => {
      if (!email || !name || !password) {
        throw new Error('All fields are required');
      }
      const newUser: User = {
        id: `customer-${Date.now()}`,
        name,
        email,
        role: 'customer',
        joinedDate: new Date().toISOString(),
        booksRead: 0,
        booksPurchased: 0,
      };
      
      setAllUsers(prev => {
        const updated = [...prev, newUser];
        AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updated));
        return updated;
      });

      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
      return newUser;
    },
    onSuccess: (data) => {
      setUser(data);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async (_?: void) => {
      await AsyncStorage.removeItem(STORAGE_KEY_USER);
    },
    onSuccess: () => {
      setUser(null);
    },
  });

  const addToCart = useCallback((book: Book) => {
    if (!user) return;
    setCart(prev => {
      const existing = prev.find(item => item.book.id === book.id);
      let updated: CartItem[];
      if (existing) {
        if (existing.quantity + 1 > book.stock) {
          Alert.alert('Out of Stock', `Only ${book.stock} copies of this book are available.`);
          return prev;
        }
        updated = prev.map(item =>
          item.book.id === book.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        if (book.stock <= 0) {
          Alert.alert('Out of Stock', 'This book is currently out of stock.');
          return prev;
        }
        updated = [...prev, { book, quantity: 1 }];
      }
      AsyncStorage.setItem(`tbc_cart_${user.id}`, JSON.stringify(updated));
      return updated;
    });
  }, [user?.id]);

  const removeFromCart = useCallback((bookId: string) => {
    if (!user) return;
    setCart(prev => {
      const updated = prev.filter(item => item.book.id !== bookId);
      AsyncStorage.setItem(`tbc_cart_${user.id}`, JSON.stringify(updated));
      return updated;
    });
  }, [user?.id]);

  const clearCart = useCallback(() => {
    if (!user) return;
    setCart([]);
    AsyncStorage.setItem(`tbc_cart_${user.id}`, JSON.stringify([]));
  }, [user?.id]);

  const cartTotal = cart.reduce((sum, item) => sum + item.book.price * item.quantity, 0);

  const purchaseBooks = useCallback(async (shippingAddress: string = 'Nairobi City Center Club Hub'): Promise<string | null> => {
    if (cart.length === 0 || !user) return null;

    // Load fresh catalog from AsyncStorage to check stock
    let freshCatalog: Book[] = [];
    try {
      const storedCatalog = await AsyncStorage.getItem('tbc_catalog');
      if (storedCatalog) {
        freshCatalog = JSON.parse(storedCatalog);
      }
    } catch (e) {
      console.log('Error reading catalog in purchaseBooks:', e);
    }

    // Validate stock
    for (const item of cart) {
      const dbBook = freshCatalog.find(b => b.id === item.book.id);
      const currentStock = dbBook ? dbBook.stock : item.book.stock;
      if (currentStock <= 0) {
        Alert.alert('Out of Stock', `"${item.book.title}" is out of stock. Please remove it from your cart before checking out.`);
        return null;
      }
      if (item.quantity > currentStock) {
        Alert.alert('Insufficient Stock', `"${item.book.title}" only has ${currentStock} copies available. Please reduce the quantity in your cart.`);
        return null;
      }
    }

    const newIds = cart.map(item => item.book.id);
    setPurchasedBookIds(prev => {
      const updated = [...new Set([...prev, ...newIds])];
      AsyncStorage.setItem(`tbc_purchased_${user.id}`, JSON.stringify(updated));
      return updated;
    });

    const orderItems: OrderItem[] = cart.map(item => ({
      bookId: item.book.id,
      bookTitle: item.book.title,
      bookCover: item.book.coverImage,
      quantity: item.quantity,
      price: item.book.price,
    }));

    const orderId = `order-${Date.now()}`;
    const newOrder: Order = {
      id: orderId,
      userId: user.id,
      userName: user.name,
      items: orderItems,
      total: cartTotal,
      status: 'pending',
      paymentStatus: 'unpaid',
      createdAt: new Date().toISOString(),
      shippingAddress,
    };

    setOrders(prev => {
      const updated = [newOrder, ...prev];
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });

    const updatedUser = { ...user, booksPurchased: user.booksPurchased + cart.length };
    setUser(updatedUser);
    AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updatedUser));
    clearCart();
    return orderId;
  }, [cart, user, clearCart, cartTotal]);

  const updateOrderStatus = useCallback((orderId: string, status: Order['status']) => {
    setOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? { ...o, status } : o);
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const updatePaymentStatus = useCallback((orderId: string, paymentStatus: Order['paymentStatus']) => {
    setOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? { ...o, paymentStatus } : o);
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const disputeOrder = useCallback((orderId: string, reason: string) => {
    setOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? { ...o, disputed: true, disputeReason: reason } : o);
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const assignUserRole = useCallback((userId: string, role: UserRole) => {
    setAllUsers(prev => {
      const updated = prev.map(u => u.id === userId ? { ...u, role } : u);
      AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const toggleUserSuspension = useCallback((userId: string) => {
    setAllUsers(prev => {
      const updated = prev.map(u => u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u);
      AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const can = useCallback((permission: Permission): boolean => {
    return hasPermission(user?.role, permission);
  }, [user]);

  const updateProfile = useCallback(async (name: string, phone?: string) => {
    if (!user) return;
    const updated = { ...user, name: name.trim(), phone: phone?.trim() ?? user.phone };
    setUser(updated);
    await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated));
    // Also update the entry in allUsers
    setAllUsers(prev => {
      const updatedAll = prev.map(u => u.id === updated.id ? { ...u, name: updated.name, phone: updated.phone } : u);
      AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updatedAll));
      return updatedAll;
    });
  }, [user]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const roleConfig = getRoleConfig(user?.role);
  const isAdmin = user?.role === 'admin';

  return {
    user,
    isLoading,
    isAdmin,
    roleConfig,
    can,
    cart,
    cartTotal,
    cartCount,
    orders,
    purchasedBookIds,
    allUsers,
    login: loginMutation.mutate,
    loginError: loginMutation.error?.message ?? null,
    isLoggingIn: loginMutation.isPending,
    signup: signupMutation.mutate,
    signupError: signupMutation.error?.message ?? null,
    isSigningUp: signupMutation.isPending,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
    addToCart,
    removeFromCart,
    clearCart,
    purchaseBooks,
    updateOrderStatus,
    updatePaymentStatus,
    disputeOrder,
    assignUserRole,
    toggleUserSuspension,
    updateProfile,
  };
});

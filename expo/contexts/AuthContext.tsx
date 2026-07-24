import React, { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { User, UserRole, CartItem, Book, OrderItem, Order } from '@/types';
import { defaultUsers, DEFAULT_PASSWORD, ADMIN_PASSWORD } from '@/mocks/users';
import { hasPermission, Permission, getRoleConfig } from '@/config/roles';
import { Alert } from 'react-native';

const STORAGE_KEY_USER = 'tbc_user';
const STORAGE_KEY_CART = 'tbc_cart';
const STORAGE_KEY_PURCHASED = 'tbc_purchased';
const STORAGE_KEY_ORDERS = 'tbc_orders';
const STORAGE_KEY_USERS = 'tbc_all_users';
const STORAGE_KEY_PASSWORDS = 'tbc_passwords'; // { [userId]: password }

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

        // Seed default user passwords if not yet stored
        const storedPasswords = await AsyncStorage.getItem(STORAGE_KEY_PASSWORDS);
        if (!storedPasswords) {
          const seedPasswords: Record<string, string> = {};
          defaultUsers.forEach(u => {
            seedPasswords[u.id] = u.role === 'admin' ? ADMIN_PASSWORD : DEFAULT_PASSWORD;
          });
          await AsyncStorage.setItem(STORAGE_KEY_PASSWORDS, JSON.stringify(seedPasswords));
        }

        // Load & Migrate Users List
        let parsedUsers = storedUsers ? JSON.parse(storedUsers) : defaultUsers;
        parsedUsers = parsedUsers.map((u: any) => {
          const normalizedUser = {
            ...u,
            isApproved: u.isApproved ?? true,
            isSuspended: Boolean(u.isSuspended),
          };
          if (normalizedUser.name === 'Sarah Chen') return { ...normalizedUser, name: 'Sarah Wairimu' };
          if (normalizedUser.name === 'James Wilson') return { ...normalizedUser, name: 'James Mwangi' };
          return normalizedUser;
        });
        setAllUsers(parsedUsers);
        await AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(parsedUsers));

        // Load & Migrate Current User
        if (storedUser) {
          let parsedUser = JSON.parse(storedUser);
          const normalizedUser = {
            ...parsedUser,
            isApproved: parsedUser.isApproved ?? true,
            isSuspended: Boolean(parsedUser.isSuspended),
          };
          if (normalizedUser.name === 'Sarah Chen') normalizedUser.name = 'Sarah Wairimu';
          if (normalizedUser.name === 'James Wilson') normalizedUser.name = 'James Mwangi';
          if (!normalizedUser.isApproved) {
            await AsyncStorage.removeItem(STORAGE_KEY_USER);
          } else {
            setUser(normalizedUser);
            await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(normalizedUser));
          }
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
      // Find user in the dynamic allUsers list (covers both defaults + signups)
      const targetUser = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!targetUser) {
        throw new Error('No account found with that email address.');
      }
      if (targetUser.isSuspended) {
        throw new Error('Your account has been suspended. Please contact admin.');
      }
      if (!targetUser.isApproved) {
        throw new Error('Your account is pending admin approval. Please wait for approval before signing in.');
      }
      // Check password against the stored passwords map
      const storedPasswords: Record<string, string> = JSON.parse(
        (await AsyncStorage.getItem(STORAGE_KEY_PASSWORDS)) ?? '{}'
      );
      const savedPassword = storedPasswords[targetUser.id];
      if (!savedPassword || savedPassword !== password) {
        throw new Error('Incorrect password. Please try again.');
      }
      await AsyncStorage.setItem(STORAGE_KEY_USER, JSON.stringify(targetUser));
      return targetUser;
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
      // Check for duplicate email
      const emailExists = allUsers.some(u => u.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        throw new Error('An account with this email already exists. Please log in instead.');
      }
      const newUser: User = {
        id: `customer-${Date.now()}`,
        name,
        email,
        role: 'customer',
        joinedDate: new Date().toISOString(),
        booksRead: 0,
        booksPurchased: 0,
        isApproved: false,
      };

      // Save new user to the users list
      const updatedUsers = [...allUsers, newUser];
      setAllUsers(updatedUsers);
      await AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updatedUsers));

      // Save the new user's password
      const storedPasswords: Record<string, string> = JSON.parse(
        (await AsyncStorage.getItem(STORAGE_KEY_PASSWORDS)) ?? '{}'
      );
      storedPasswords[newUser.id] = password;
      await AsyncStorage.setItem(STORAGE_KEY_PASSWORDS, JSON.stringify(storedPasswords));

      return newUser;
    },
    onSuccess: () => {
      // Intentionally do not sign the user in; they must wait for admin approval.
    },
  });

  const resetPassword = useCallback(async (email: string, newPassword: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const targetUser = allUsers.find(u => u.email.toLowerCase() === normalizedEmail);
    if (!targetUser) {
      throw new Error('No account found with that email address.');
    }
    if (!newPassword.trim() || newPassword.trim().length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const storedPasswords: Record<string, string> = JSON.parse(
      (await AsyncStorage.getItem(STORAGE_KEY_PASSWORDS)) ?? '{}'
    );
    storedPasswords[targetUser.id] = newPassword.trim();
    await AsyncStorage.setItem(STORAGE_KEY_PASSWORDS, JSON.stringify(storedPasswords));
    return targetUser;
  }, [allUsers]);

  const logoutMutation = useMutation({
    mutationFn: async (_?: void) => {
      await AsyncStorage.removeItem(STORAGE_KEY_USER);
    },
    onSuccess: () => {
      setUser(null);
    },
  });

  const addToCart = useCallback((book: Book, quantityToAdd: number = 1) => {
    if (!user) return;
    if (book.isBorrowable) {
      Alert.alert('Borrowable Book', 'This book is borrowable and cannot be purchased.');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.book.id === book.id);
      let updated: CartItem[];
      if (existing) {
        if (existing.quantity + quantityToAdd > book.stock) {
          Alert.alert('Out of Stock', `Only ${book.stock} copies of this book are available.`);
          return prev;
        }
        updated = prev.map(item =>
          item.book.id === book.id
            ? { ...item, quantity: item.quantity + quantityToAdd }
            : item
        );
      } else {
        if (book.stock < quantityToAdd) {
          Alert.alert('Out of Stock', `Only ${book.stock} copies available.`);
          return prev;
        }
        updated = [...prev, { book, quantity: quantityToAdd }];
      }
      AsyncStorage.setItem(`tbc_cart_${user.id}`, JSON.stringify(updated));
      return updated;
    });
  }, [user?.id]);

  const updateCartQuantity = useCallback((bookId: string, delta: number) => {
    if (!user) return;
    setCart(prev => {
      const existing = prev.find(item => item.book.id === bookId);
      if (!existing) return prev;
      
      const newQuantity = existing.quantity + delta;
      
      if (newQuantity > existing.book.stock) {
        Alert.alert('Out of Stock', `Only ${existing.book.stock} copies available.`);
        return prev;
      }
      
      if (newQuantity <= 0) {
        // Instead of removing automatically, just don't go below 1
        return prev;
      }

      const updated = prev.map(item => 
        item.book.id === bookId ? { ...item, quantity: newQuantity } : item
      );
      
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

  const submitOrderPayment = useCallback((
    orderId: string,
    details: { method: 'mpesa' | 'card'; mpesaCode?: string; cardLast4?: string }
  ) => {
    setOrders(prev => {
      const updated = prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              paymentStatus: 'pending-confirmation' as const,
              paymentMethod: details.method,
              mpesaCode: details.mpesaCode,
              cardLast4: details.cardLast4,
              paymentRejected: false,
              paymentRejectionReason: undefined,
            }
          : o
      );
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const rejectOrderPayment = useCallback((orderId: string, reason: string) => {
    setOrders(prev => {
      const updated = prev.map(o =>
        o.id === orderId
          ? {
              ...o,
              paymentStatus: 'unpaid' as const,
              paymentRejected: true,
              paymentRejectionReason: reason,
            }
          : o
      );
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const confirmClientReceipt = useCallback((orderId: string) => {
    setOrders(prev => {
      const updated = prev.map(o => o.id === orderId ? {
        ...o,
        status: 'delivered' as const,
        clientConfirmed: true,
        clientConfirmedAt: new Date().toISOString()
      } : o);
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

  const resolveDispute = useCallback((orderId: string, resolution: 'in-favor' | 'against') => {
    setOrders(prev => {
      const updated = prev.map(o => 
        o.id === orderId 
          ? { ...o, disputed: false, disputeResolution: resolution, disputeResolvedAt: new Date().toISOString() } 
          : o
      );
      AsyncStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const deleteOrder = useCallback((orderId: string) => {
    setOrders(prev => {
      const updated = prev.filter(o => o.id !== orderId);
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

  const deleteUser = useCallback((userId: string) => {
    if (userId === user?.id) return; // cannot delete yourself
    setAllUsers(prev => {
      const updated = prev.filter(u => u.id !== userId);
      AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updated));
      return updated;
    });
    // Clean up stored password for the deleted user
    AsyncStorage.getItem(STORAGE_KEY_PASSWORDS).then(raw => {
      const passwords: Record<string, string> = JSON.parse(raw ?? '{}');
      delete passwords[userId];
      AsyncStorage.setItem(STORAGE_KEY_PASSWORDS, JSON.stringify(passwords));
    });
  }, [user?.id]);

  const toggleUserSuspension = useCallback((userId: string) => {
    setAllUsers(prev => {
      const updated = prev.map(u => u.id === userId ? { ...u, isSuspended: !u.isSuspended } : u);
      AsyncStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const approveUser = useCallback((userId: string) => {
    setAllUsers(prev => {
      const updated = prev.map(u => u.id === userId ? { ...u, isApproved: true } : u);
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
    signup: signupMutation.mutateAsync,
    signupError: signupMutation.error?.message ?? null,
    isSigningUp: signupMutation.isPending,
    resetPassword,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    purchaseBooks,
    updateOrderStatus,
    updatePaymentStatus,
    submitOrderPayment,
    rejectOrderPayment,
    confirmClientReceipt,
    disputeOrder,
    resolveDispute,
    deleteOrder,
    assignUserRole,
    toggleUserSuspension,
    approveUser,
    deleteUser,
    updateProfile,
  };
});

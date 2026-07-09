import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2, ShoppingBag, ArrowLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { CartItem } from '@/types';
import { formatKES } from '@/utils/currency';

function CartItemRow({ item, onRemove }: { item: CartItem; onRemove: () => void }) {
  return (
    <View style={styles.cartItem}>
      <Image
        source={{ uri: item.book.coverImage }}
        style={styles.cartCover}
        contentFit="cover"
      />
      <View style={styles.cartInfo}>
        <Text style={styles.cartTitle} numberOfLines={2}>{item.book.title}</Text>
        <Text style={styles.cartAuthor}>{item.book.author}</Text>
        <View style={styles.cartBottom}>
          <Text style={styles.cartPrice}>{formatKES(item.book.price * item.quantity)}</Text>
          <Text style={styles.cartQty}>Qty: {item.quantity}</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.removeButton} onPress={onRemove}>
        <Trash2 size={18} color={Colors.error} />
      </TouchableOpacity>
    </View>
  );
}

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { cart, cartTotal, removeFromCart, purchaseBooks } = useAuth();
  const buttonScale = useRef(new Animated.Value(1)).current;

  const handleCheckout = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const orderId = purchaseBooks();
    if (!orderId) return;
    Alert.alert(
      'Payment Successful!',
      'Your books have been ordered. Would you like to view your receipt?',
      [
        { text: 'Later', onPress: () => router.back() },
        {
          text: 'View Receipt',
          onPress: () => router.replace(`/receipt?orderId=${orderId}`),
        },
      ]
    );
  };

  const handleRemove = (bookId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    removeFromCart(bookId);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'My Cart',
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.text,
          headerShadowVisible: false,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.headerBack}>
              <ArrowLeft size={22} color={Colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      {cart.length === 0 ? (
        <View style={styles.emptyState}>
          <ShoppingBag size={60} color={Colors.border} />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>Browse our shop to find your next great read</Text>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={() => router.back()}
          >
            <Text style={styles.browseButtonText}>Browse Books</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {cart.map(item => (
              <CartItemRow
                key={item.book.id}
                item={item}
                onRemove={() => handleRemove(item.book.id)}
              />
            ))}
          </ScrollView>

          <View style={[styles.checkoutBar, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalPrice}>{formatKES(cartTotal)}</Text>
            </View>
            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={handleCheckout}
                onPressIn={() => Animated.spring(buttonScale, { toValue: 0.96, useNativeDriver: true }).start()}
                onPressOut={() => Animated.spring(buttonScale, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
                activeOpacity={0.9}
                testID="checkout-button"
              >
                <Text style={styles.checkoutText}>Checkout</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerBack: {
    marginRight: 8,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 160,
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  cartCover: {
    width: 70,
    height: 100,
    borderRadius: 10,
  },
  cartInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'space-between',
  },
  cartTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  cartAuthor: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  cartBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  cartPrice: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  cartQty: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  removeButton: {
    justifyContent: 'center',
    paddingLeft: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  browseButton: {
    marginTop: 24,
    paddingHorizontal: 28,
    paddingVertical: 14,
    backgroundColor: Colors.primary,
    borderRadius: 14,
  },
  browseButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  checkoutBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  totalLabel: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  checkoutButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  checkoutText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
});

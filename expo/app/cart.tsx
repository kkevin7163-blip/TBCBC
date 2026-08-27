import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2, ShoppingBag, ArrowLeft, MapPin, X, Plus, Minus } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { CartItem } from '@/types';
import { formatKES } from '@/utils/currency';

function CartItemRow({ item, onRemove, onUpdateQty }: { item: CartItem; onRemove: () => void; onUpdateQty: (delta: number) => void }) {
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
        <View style={styles.cartStockRow}>
          <Text style={styles.cartStockText}>
            {item.book.stock > 0 ? `📦 In Stock: ${item.book.stock} available` : '🔴 Out of Stock'}
          </Text>
          {item.quantity >= item.book.stock && (
            <Text style={styles.cartMaxText}>(Max limit)</Text>
          )}
        </View>
        <View style={styles.cartBottom}>
          <Text style={styles.cartPrice}>{formatKES(item.book.price * item.quantity)}</Text>
          
          <View style={styles.qtyControls}>
            <TouchableOpacity 
              style={styles.qtyControlBtn}
              onPress={() => onUpdateQty(-1)}
              disabled={item.quantity <= 1}
            >
              <Minus size={14} color={item.quantity <= 1 ? Colors.textMuted : Colors.text} />
            </TouchableOpacity>
            <Text style={styles.qtyControlText}>{item.quantity}</Text>
            <TouchableOpacity 
              style={styles.qtyControlBtn}
              onPress={() => onUpdateQty(1)}
              disabled={item.quantity >= item.book.stock}
            >
              <Plus size={14} color={item.quantity >= item.book.stock ? Colors.textMuted : Colors.text} />
            </TouchableOpacity>
          </View>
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
  const { cart, cartTotal, removeFromCart, updateCartQuantity, purchaseBooks } = useAuth();
  const buttonScale = useRef(new Animated.Value(1)).current;
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [county, setCounty] = useState('');
  const [town, setTown] = useState('');
  const [street, setStreet] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const openAddressModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddressModal(true);
  };

  const handleConfirmCheckout = async () => {
    if (!county.trim() || !town.trim() || !street.trim()) {
      Alert.alert('Details Required', 'Please enter your County, Town, and Street of delivery to continue.');
      return;
    }
    setIsProcessing(true);
    setShowAddressModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const combinedAddress = `${street.trim()}, ${town.trim()}, ${county.trim()} County`;
    const orderId = await purchaseBooks(combinedAddress);
    setIsProcessing(false);
    if (!orderId) return;
    Alert.alert(
      'Order Placed Successfully! 🎉',
      'Your order has been placed as unpaid. Please go to "My Orders" to make the payment.',
      [
        { text: 'Later', onPress: () => router.back() },
        {
          text: 'Go to Orders',
          onPress: () => router.replace('/orders'),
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
                onUpdateQty={(delta) => updateCartQuantity(item.book.id, delta)}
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
                style={[styles.checkoutButton, isProcessing && { opacity: 0.7 }]}
                onPress={openAddressModal}
                onPressIn={() => Animated.spring(buttonScale, { toValue: 0.96, useNativeDriver: true }).start()}
                onPressOut={() => Animated.spring(buttonScale, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
                activeOpacity={0.9}
                disabled={isProcessing}
                testID="checkout-button"
              >
                <Text style={styles.checkoutText}>{isProcessing ? 'Processing…' : 'Checkout'}</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </>
      )}

      {/* Delivery Address Modal */}
      <Modal visible={showAddressModal} transparent animationType="slide" onRequestClose={() => setShowAddressModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <MapPin size={20} color={Colors.primary} />
                <Text style={styles.modalTitle}>Delivery Address</Text>
              </View>
              <TouchableOpacity onPress={() => setShowAddressModal(false)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Enter where you&apos;d like your books delivered</Text>
            <TextInput
              style={styles.addressInput}
              placeholder="County (e.g. Nairobi)"
              placeholderTextColor={Colors.textMuted}
              value={county}
              onChangeText={setCounty}
            />
            <TextInput
              style={styles.addressInput}
              placeholder="Town (e.g. Westlands)"
              placeholderTextColor={Colors.textMuted}
              value={town}
              onChangeText={setTown}
            />
            <TextInput
              style={styles.addressInput}
              placeholder="Street / Delivery details (e.g. 12 Kenyatta Ave)"
              placeholderTextColor={Colors.textMuted}
              value={street}
              onChangeText={setStreet}
            />
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                (!county.trim() || !town.trim() || !street.trim()) && styles.confirmBtnDisabled
              ]}
              onPress={handleConfirmCheckout}
              activeOpacity={0.85}
              disabled={!county.trim() || !town.trim() || !street.trim()}
            >
              <Text style={styles.confirmBtnText}>Confirm Order</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  cartStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  cartStockText: {
    fontSize: 11,
    color: '#0E7490',
    fontWeight: '600' as const,
  },
  cartMaxText: {
    fontSize: 10,
    color: '#E67E22',
    fontWeight: '700' as const,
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
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  qtyControlBtn: {
    padding: 6,
  },
  qtyControlText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
    minWidth: 18,
    textAlign: 'center',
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
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 28,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: 18,
  },
  addressInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 12,
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
});

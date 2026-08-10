import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Package, Clock, Truck, CheckCircle, ShoppingBag, Receipt as ReceiptIcon, AlertTriangle, X, MessageSquare, CreditCard, Smartphone } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { Order, OrderStatus, Shipment } from '@/types';
import { formatKES } from '@/utils/currency';

const statusConfig: Record<OrderStatus, { icon: React.ReactNode; color: string; label: string }> = {
  pending: { icon: <Clock size={14} color="#E67E22" />, color: '#FFF8E7', label: 'Pending' },
  confirmed: { icon: <Package size={14} color="#3B82F6" />, color: '#EBF5FF', label: 'Confirmed' },
  shipped: { icon: <Truck size={14} color="#2D6A4F" />, color: '#E8F5E9', label: 'Shipped' },
  delivered: { icon: <CheckCircle size={14} color="#1B4332" />, color: '#E8F5E9', label: 'Delivered' },
};

function OrderCard({
  order,
  shipment,
  onDispute,
  onPayPress,
  onConfirmReceipt,
  onFeedbackPress,
  onCancelOrder,
}: {
  order: Order;
  shipment?: Shipment;
  onDispute: (order: Order) => void;
  onPayPress: (order: Order) => void;
  onConfirmReceipt: (order: Order) => void;
  onFeedbackPress: (order: Order) => void;
  onCancelOrder: (order: Order) => void;
}) {
  const config = statusConfig[order.status];
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isReceiptLocked = order.paymentStatus !== 'paid';

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{order.id.slice(-6)}</Text>
        <View style={[styles.statusBadge, { backgroundColor: config.color }]}>
          {config.icon}
          <Text style={styles.statusText}>
            {shipment?.status === 'delivered' && !order.clientConfirmed
              ? 'Delivered (Unconfirmed)'
              : config.label}
          </Text>
        </View>
      </View>
      <Text style={styles.orderDate}>{formattedDate}</Text>

      {/* Progress alert notification */}
      {shipment && (
        <View style={styles.progressNotification}>
          <Text style={styles.progressText}>
            Status: <Text style={{ fontWeight: '700', color: Colors.primary }}>{shipment.status.replace('-', ' ')}</Text>
            {shipment.driverName ? ` (Driver: ${shipment.driverName})` : ''}
          </Text>
        </View>
      )}

      {order.paymentRejected && (
        <View style={styles.rejectionBanner}>
          <AlertTriangle size={13} color="#C0392B" />
          <Text style={styles.rejectionBannerText}>
            Payment rejected{order.paymentRejectionReason ? `: ${order.paymentRejectionReason}` : ''} — please re-submit payment.
          </Text>
        </View>
      )}

      {order.disputed && (
        <View style={styles.disputeBanner}>
          <AlertTriangle size={13} color="#C0392B" />
          <Text style={styles.disputeBannerText}>Payment disputed — under review</Text>
        </View>
      )}

      {order.disputeResolution && (
        <View style={[
          styles.disputeBanner, 
          order.disputeResolution === 'in-favor' ? styles.resolutionInFavor : styles.resolutionAgainst
        ]}>
          {order.disputeResolution === 'in-favor' ? (
            <CheckCircle size={13} color="#2D6A4F" />
          ) : (
            <X size={13} color="#C0392B" />
          )}
          <Text style={[
            styles.disputeBannerText,
            order.disputeResolution === 'in-favor' ? styles.resolutionInFavorText : styles.resolutionAgainstText
          ]}>
            {order.disputeResolution === 'in-favor' 
              ? 'Dispute resolved in your favor — payment confirmed' 
              : 'Dispute resolved against you — original payment stands'}
          </Text>
        </View>
      )}

      {order.items.map((item, idx) => (
        <View key={idx} style={styles.orderItem}>
          <Image
            source={{ uri: item.bookCover }}
            style={styles.itemCover}
            contentFit="cover"
          />
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={1}>{item.bookTitle}</Text>
            <Text style={styles.itemMeta}>Qty: {item.quantity} x {formatKES(item.price)}</Text>
          </View>
        </View>
      ))}

      <View style={styles.orderFooter}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>{formatKES(order.total)}</Text>
      </View>

      {/* Payment details status */}
      <View style={styles.paymentStatusRow}>
        <Text style={styles.paymentStatusLabel}>Payment Status: </Text>
        <Text style={[
          styles.paymentStatusVal,
          order.paymentStatus === 'paid' ? { color: '#2D6A4F' } : order.paymentStatus === 'pending-confirmation' ? { color: '#E67E22' } : { color: '#C0392B' }
        ]}>
          {order.paymentStatus === 'paid' ? 'Paid & Confirmed' : order.paymentStatus === 'pending-confirmation' ? 'Pending Confirmation' : 'Unpaid'}
        </Text>
      </View>

      <View style={styles.actionRow}>
        {order.paymentStatus === 'unpaid' && (
          <>
            <TouchableOpacity
              style={styles.payNowBtn}
              onPress={() => onPayPress(order)}
            >
              <CreditCard size={15} color="#FFFFFF" />
              <Text style={styles.payNowBtnText}>Pay Now</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => onCancelOrder(order)}
            >
              <X size={15} color="#C0392B" />
              <Text style={styles.cancelBtnText}>Cancel Order</Text>
            </TouchableOpacity>
          </>
        )}

        {shipment?.status === 'delivered' && !order.clientConfirmed && (
          <TouchableOpacity
            style={styles.confirmReceiptBtn}
            onPress={() => onConfirmReceipt(order)}
          >
            <CheckCircle size={15} color="#FFFFFF" />
            <Text style={styles.confirmReceiptBtnText}>Confirm Receipt</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.receiptButton, isReceiptLocked && styles.receiptButtonDisabled]}
          onPress={() => {
            if (isReceiptLocked) {
              Alert.alert('Receipt Locked', 'Receipt will be available once the finance manager confirms your payment.');
            } else {
              router.push(`/receipt?orderId=${order.id}`);
            }
          }}
        >
          <ReceiptIcon size={16} color={isReceiptLocked ? Colors.textMuted : Colors.primary} />
          <Text style={[styles.receiptButtonText, isReceiptLocked && { color: Colors.textMuted }]}>
            {isReceiptLocked ? 'Receipt Pending' : 'View Receipt'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.feedbackBtn}
          onPress={() => onFeedbackPress(order)}
        >
          <MessageSquare size={16} color={Colors.primary} />
          <Text style={styles.feedbackBtnText}>Feedback</Text>
        </TouchableOpacity>

        {!order.disputed && order.paymentStatus === 'paid' && (
          <TouchableOpacity
            style={styles.disputeButton}
            onPress={() => onDispute(order)}
          >
            <AlertTriangle size={16} color="#C0392B" />
            <Text style={styles.disputeButtonText}>Dispute</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user, orders, confirmClientReceipt, disputeOrder, deleteOrder, submitOrderPayment } = useAuth();
  const { shipments, addTransaction, startConversation } = useApp();
  const [disputingOrder, setDisputingOrder] = useState<Order | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  
  // Payment Modal State
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'card'>('mpesa');
  // M-Pesa
  const [mpesaCode, setMpesaCode] = useState('');
  // Card
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const userOrders = orders.filter(o => o.userId === user?.id);

  const handleSubmitDispute = () => {
    if (!disputeReason.trim() || !disputingOrder) {
      Alert.alert('Reason Required', 'Please describe the issue with your payment.');
      return;
    }
    disputeOrder(disputingOrder.id, disputeReason.trim());
    setDisputingOrder(null);
    setDisputeReason('');
    Alert.alert('Dispute Submitted', 'Our finance team will review your payment dispute within 2–3 business days.');
  };

  const MPESA_CODE_REGEX = /^[A-Z0-9]{11}$/;
  // Code must contain at least one letter AND at least one digit
  const mpesaHasBothLettersAndNumbers = (code: string) =>
    /[A-Z]/.test(code) && /[0-9]/.test(code);

  const resetPaymentModal = () => {
    setPayingOrder(null);
    setMpesaCode('');
    setCardNumber('');
    setCardHolder('');
    setCardExpiry('');
    setCardCvv('');
    setPaymentMethod('mpesa');
  };

  const handleSubmitPayment = () => {
    if (!payingOrder) return;

    if (paymentMethod === 'mpesa') {
      const code = mpesaCode.trim().toUpperCase();
      if (!MPESA_CODE_REGEX.test(code)) {
        Alert.alert(
          'Invalid M-Pesa Code',
          'Please enter a valid 11-character M-Pesa transaction code.\nThe code must contain both letters AND numbers (e.g. QGH7XKBN9R1).'
        );
        return;
      }
      if (!mpesaHasBothLettersAndNumbers(code)) {
        Alert.alert(
          'Invalid M-Pesa Code',
          'The M-Pesa code must contain both letters AND numbers — it cannot be all letters or all digits.\n\nExample: QGH7XKBN9R1'
        );
        return;
      }
      submitOrderPayment(payingOrder.id, { method: 'mpesa', mpesaCode: code });
      addTransaction({
        id: `txn-ord-${payingOrder.id}-${Date.now()}`,
        type: 'revenue',
        category: 'book-sales',
        description: `M-Pesa Payment for Order #${payingOrder.id.slice(-6)} — Code: ${code}`,
        amount: payingOrder.total,
        date: new Date().toISOString(),
        orderId: payingOrder.id,
        status: 'pending',
      });
    } else {
      // Card validation
      const digits = cardNumber.replace(/\s/g, '');
      const [expMonth, expYear] = cardExpiry.split('/');
      const now = new Date();
      const expM = parseInt(expMonth, 10);
      const expY = parseInt('20' + (expYear ?? ''), 10);
      const isValidCard = digits.length === 16 && /^\d+$/.test(digits);
      const isValidHolder = cardHolder.trim().length >= 2;
      const isValidExpiry =
        !isNaN(expM) && expM >= 1 && expM <= 12 &&
        !isNaN(expY) &&
        (expY > now.getFullYear() || (expY === now.getFullYear() && expM >= now.getMonth() + 1));
      const isValidCvv = /^\d{3,4}$/.test(cardCvv.trim());

      if (!isValidCard) {
        Alert.alert('Invalid Card Number', 'Please enter a valid 16-digit card number.');
        return;
      }
      if (!isValidHolder) {
        Alert.alert('Invalid Name', 'Please enter the cardholder name as it appears on the card.');
        return;
      }
      if (!isValidExpiry) {
        Alert.alert('Invalid Expiry', 'Please enter a valid expiry date (MM/YY) that has not passed.');
        return;
      }
      if (!isValidCvv) {
        Alert.alert('Invalid CVV', 'Please enter the 3 or 4 digit CVV from the back of your card.');
        return;
      }
      const last4 = digits.slice(-4);
      submitOrderPayment(payingOrder.id, { method: 'card', cardLast4: last4 });
      addTransaction({
        id: `txn-ord-${payingOrder.id}-${Date.now()}`,
        type: 'revenue',
        category: 'book-sales',
        description: `Card Payment for Order #${payingOrder.id.slice(-6)} — **** ${last4}`,
        amount: payingOrder.total,
        date: new Date().toISOString(),
        orderId: payingOrder.id,
        status: 'pending',
      });
    }

    resetPaymentModal();
    Alert.alert(
      'Payment Submitted! 💳',
      'Your payment has been sent to the Finance Manager for verification. Once approved, your receipt will be unlocked.'
    );
  };

  const handleConfirmReceipt = (order: Order) => {
    Alert.alert(
      'Confirm Receipt',
      'Are you sure you have received all the books in this order?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Received',
          onPress: () => {
            confirmClientReceipt(order.id);
            Alert.alert('Thank You! 🎉', 'Your order is now marked as fully completed.');
          }
        },
      ]
    );
  };

  const handleCancelOrder = (order: Order) => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? This action cannot be undone.',
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: () => {
            deleteOrder(order.id);
            Alert.alert('Order Cancelled', 'The order has been removed.');
          }
        },
      ]
    );
  };

  const handleFeedback = (order: Order) => {
    if (!user) return;
    // Direct chat connection to the logistics/shipping manager (Marcus Bell)
    const convId = startConversation(user.id, user.name, 'manager-1', 'Marcus Bell');
    router.push({
      pathname: '/chat-room',
      params: { id: convId, name: 'Marcus Bell' }
    });
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={userOrders}
        keyExtractor={item => item.id}
        renderItem={({ item }) => {
          const shipment = shipments.find(s => s.orderId === item.id);
          return (
            <OrderCard
              order={item}
              shipment={shipment}
              onDispute={setDisputingOrder}
              onPayPress={setPayingOrder}
              onConfirmReceipt={handleConfirmReceipt}
              onFeedbackPress={handleFeedback}
              onCancelOrder={handleCancelOrder}
            />
          );
        }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <ShoppingBag size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySubtext}>Your purchase history will appear here</Text>
          </View>
        }
      />

      {/* Payment Modal */}
      <Modal visible={!!payingOrder} transparent animationType="fade" onRequestClose={resetPaymentModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Complete Payment</Text>
              <TouchableOpacity onPress={resetPaymentModal}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Order #{payingOrder?.id.slice(-6)} — {formatKES(payingOrder?.total ?? 0)}
            </Text>
            
            <View style={styles.paymentMethodTabs}>
              <TouchableOpacity 
                style={[styles.methodTab, paymentMethod === 'mpesa' && styles.methodTabActive]} 
                onPress={() => setPaymentMethod('mpesa')}
              >
                <Smartphone size={16} color={paymentMethod === 'mpesa' ? '#FFFFFF' : Colors.textSecondary} />
                <Text style={[styles.methodTabText, paymentMethod === 'mpesa' && styles.methodTabTextActive]}>M-Pesa</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.methodTab, paymentMethod === 'card' && styles.methodTabActive]} 
                onPress={() => setPaymentMethod('card')}
              >
                <CreditCard size={16} color={paymentMethod === 'card' ? '#FFFFFF' : Colors.textSecondary} />
                <Text style={[styles.methodTabText, paymentMethod === 'card' && styles.methodTabTextActive]}>Bank / Card</Text>
              </TouchableOpacity>
            </View>

            {paymentMethod === 'mpesa' ? (
              <View style={styles.formContainer}>
                <Text style={styles.instructionText}>
                  Send payment of <Text style={{ fontWeight: '700' }}>{formatKES(payingOrder?.total ?? 0)}</Text> to Paybill/Till, then enter your 11-character M-Pesa transaction code below.
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="M-Pesa Code (e.g. UGJIZZBCNFR)"
                  placeholderTextColor={Colors.textMuted}
                  value={mpesaCode}
                  onChangeText={(val) => setMpesaCode(val.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={11}
                />
              </View>
            ) : (
              <View style={styles.formContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Card Number (16 digits)"
                  placeholderTextColor={Colors.textMuted}
                  value={cardNumber}
                  onChangeText={(val) => {
                    const clean = val.replace(/\D/g, '').slice(0, 16);
                    setCardNumber(clean);
                  }}
                  keyboardType="numeric"
                  maxLength={16}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="Cardholder Name"
                  placeholderTextColor={Colors.textMuted}
                  value={cardHolder}
                  onChangeText={setCardHolder}
                />
                <View style={styles.rowInputs}>
                  <TextInput
                    style={[styles.textInput, { flex: 1, marginRight: 8 }]}
                    placeholder="Expiry (MM/YY)"
                    placeholderTextColor={Colors.textMuted}
                    value={cardExpiry}
                    onChangeText={(val) => {
                      let clean = val.replace(/\D/g, '');
                      if (clean.length > 2) {
                        clean = clean.slice(0, 2) + '/' + clean.slice(2, 4);
                      }
                      setCardExpiry(clean);
                    }}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                  <TextInput
                    style={[styles.textInput, { flex: 1 }]}
                    placeholder="CVV"
                    placeholderTextColor={Colors.textMuted}
                    value={cardCvv}
                    onChangeText={(val) => setCardCvv(val.replace(/\D/g, '').slice(0, 4))}
                    keyboardType="numeric"
                    maxLength={4}
                    secureTextEntry
                  />
                </View>
              </View>
            )}

            <TouchableOpacity 
              style={[styles.submitBtn, { marginTop: 16 }]} 
              onPress={handleSubmitPayment}
            >
              <Text style={styles.submitBtnText}>Submit Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Dispute Modal */}
      <Modal visible={!!disputingOrder} transparent animationType="fade" onRequestClose={() => setDisputingOrder(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Dispute Payment</Text>
              <TouchableOpacity onPress={() => setDisputingOrder(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Order #{disputingOrder?.id.slice(-6)} — {formatKES(disputingOrder?.total ?? 0)}
            </Text>
            <Text style={styles.modalLabel}>Describe the issue:</Text>
            <TextInput
              style={styles.textArea}
              placeholder="e.g. Charged but no book received, double-charged, wrong amount..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={disputeReason}
              onChangeText={setDisputeReason}
              textAlignVertical="top"
            />
            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitDispute}>
              <Text style={styles.submitBtnText}>Submit Dispute</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.cardBorder,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  listContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24 },
  orderCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 18,
    borderWidth: 1, borderColor: Colors.cardBorder, marginBottom: 14,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  statusText: { fontSize: 12, fontWeight: '500' as const, color: Colors.textSecondary },
  orderDate: { fontSize: 12, color: Colors.textMuted, marginTop: 4, marginBottom: 14 },
  disputeBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FDECEA', borderRadius: 8, padding: 8, marginBottom: 10,
  },
  disputeBannerText: { fontSize: 12, color: '#C0392B', fontWeight: '500' as const },
  resolutionInFavor: { backgroundColor: '#E8F5E9' },
  resolutionAgainst: { backgroundColor: '#FDECEA' },
  resolutionInFavorText: { color: '#2D6A4F' },
  resolutionAgainstText: { color: '#C0392B' },
  orderItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.divider,
  },
  itemCover: { width: 40, height: 56, borderRadius: 6 },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemTitle: { fontSize: 14, fontWeight: '500' as const, color: Colors.text },
  itemMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  orderFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.divider, marginTop: 8,
  },
  totalLabel: { fontSize: 14, color: Colors.textSecondary, fontWeight: '500' as const },
  totalValue: { fontSize: 18, fontWeight: '700' as const, color: Colors.primary },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  receiptButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.primary,
  },
  receiptButtonDisabled: {
    borderColor: Colors.border,
  },
  receiptButtonText: { fontSize: 13, fontWeight: '600' as const, color: Colors.primary },
  disputeButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: '#FDECEA', borderWidth: 1, borderColor: '#C0392B',
  },
  disputeButtonText: { fontSize: 13, fontWeight: '600' as const, color: '#C0392B' },
  payNowBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  payNowBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
  cancelBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: '#C0392B18',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#C0392B' },
  confirmReceiptBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: '#2D6A4F',
  },
  confirmReceiptBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
  feedbackBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.primary,
  },
  feedbackBtnText: { fontSize: 13, fontWeight: '600' as const, color: Colors.primary },
  paymentStatusRow: {
    flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 4,
  },
  paymentStatusLabel: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' as const },
  paymentStatusVal: { fontSize: 13, fontWeight: '700' as const },
  progressNotification: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 10, padding: 10, marginBottom: 12,
    borderLeftWidth: 4, borderLeftColor: Colors.primary,
  },
  progressText: { fontSize: 12, color: Colors.textSecondary },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 14, color: Colors.textMuted, marginTop: 4 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  modalTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  modalSubtitle: { fontSize: 13, color: Colors.textMuted, marginBottom: 18 },
  modalLabel: { fontSize: 14, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 8 },
  textArea: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14,
    fontSize: 14, color: Colors.text, borderWidth: 1, borderColor: Colors.cardBorder,
    minHeight: 100, marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: { fontSize: 15, fontWeight: '700' as const, color: '#FFFFFF' },
  // Radio Options for Payment
  methodOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14,
    marginBottom: 8, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  methodOptionActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '0a' },
  methodText: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.textMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  rejectionBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FDECEA', borderRadius: 8, padding: 8, marginBottom: 10,
  },
  rejectionBannerText: { fontSize: 12, color: '#C0392B', fontWeight: '500' as const },
  paymentMethodTabs: {
    flexDirection: 'row',
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    padding: 4,
    marginBottom: 16,
  },
  methodTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
  },
  methodTabActive: {
    backgroundColor: Colors.primary,
  },
  methodTabText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  methodTabTextActive: {
    color: '#FFFFFF',
  },
  formContainer: {
    gap: 12,
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.text,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 8,
  },
});

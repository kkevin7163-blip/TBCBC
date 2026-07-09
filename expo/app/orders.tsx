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
import { ArrowLeft, Package, Clock, Truck, CheckCircle, ShoppingBag, Receipt as ReceiptIcon, AlertTriangle, X } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { Order, OrderStatus } from '@/types';
import { formatKES } from '@/utils/currency';

const statusConfig: Record<OrderStatus, { icon: React.ReactNode; color: string; label: string }> = {
  pending: { icon: <Clock size={14} color="#E67E22" />, color: '#FFF8E7', label: 'Pending' },
  confirmed: { icon: <Package size={14} color="#3B82F6" />, color: '#EBF5FF', label: 'Confirmed' },
  shipped: { icon: <Truck size={14} color="#2D6A4F" />, color: '#E8F5E9', label: 'Shipped' },
  delivered: { icon: <CheckCircle size={14} color="#1B4332" />, color: '#E8F5E9', label: 'Delivered' },
};

function OrderCard({ order, onDispute }: { order: Order; onDispute: (order: Order) => void }) {
  const config = statusConfig[order.status];
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{order.id.slice(-6)}</Text>
        <View style={[styles.statusBadge, { backgroundColor: config.color }]}>
          {config.icon}
          <Text style={styles.statusText}>{config.label}</Text>
        </View>
      </View>
      <Text style={styles.orderDate}>{formattedDate}</Text>

      {order.disputed && (
        <View style={styles.disputeBanner}>
          <AlertTriangle size={13} color="#C0392B" />
          <Text style={styles.disputeBannerText}>Payment disputed — under review</Text>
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

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.receiptButton}
          onPress={() => router.push(`/receipt?orderId=${order.id}`)}
        >
          <ReceiptIcon size={16} color={Colors.primary} />
          <Text style={styles.receiptButtonText}>View Receipt</Text>
        </TouchableOpacity>

        {!order.disputed && (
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
  const { orders, user, disputeOrder } = useAuth();
  const [disputingOrder, setDisputingOrder] = useState<Order | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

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
        renderItem={({ item }) => <OrderCard order={item} onDispute={setDisputingOrder} />}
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
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  receiptButton: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 11, borderRadius: 10,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.primary,
  },
  receiptButtonText: { fontSize: 13, fontWeight: '600' as const, color: Colors.primary },
  disputeButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 10,
    backgroundColor: '#FDECEA', borderWidth: 1, borderColor: '#C0392B',
  },
  disputeButtonText: { fontSize: 13, fontWeight: '600' as const, color: '#C0392B' },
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
    backgroundColor: '#C0392B', borderRadius: 12, paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: { fontSize: 15, fontWeight: '700' as const, color: '#FFFFFF' },
});

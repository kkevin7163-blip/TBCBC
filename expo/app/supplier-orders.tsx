import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform,
  TextInput, Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Package, Clock, Truck, CheckCircle, Download,
  DollarSign, ThumbsUp, X,
  ShieldCheck, Banknote, ReceiptText,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { SupplierOrder } from '@/types';
import { formatKES, formatKESDecimal } from '@/utils/currency';

// ── Status config ────────────────────────────────────────────────────────────
type OrderStatus = SupplierOrder['status'];

const statusConfig: Record<OrderStatus, { color: string; label: string; icon: React.ReactNode }> = {
  'requested':        { color: '#E67E22', label: 'Requested',         icon: <Clock size={13} color="#E67E22" /> },
  'accepted':         { color: '#8E44AD', label: 'Accepted',          icon: <ThumbsUp size={13} color="#8E44AD" /> },
  'price-confirmed':  { color: '#3B82F6', label: 'Price Confirmed',   icon: <ShieldCheck size={13} color="#3B82F6" /> },
  'shipped':          { color: '#2980B9', label: 'Shipped',           icon: <Truck size={13} color="#2980B9" /> },
  'received':         { color: '#16A085', label: 'Received',          icon: <Package size={13} color="#16A085" /> },
  'payment-pending':  { color: '#E67E22', label: 'Payment Pending',   icon: <Banknote size={13} color="#E67E22" /> },
  'payment-confirmed':{ color: '#2D6A4F', label: 'Payment Confirmed', icon: <CheckCircle size={13} color="#2D6A4F" /> },
};

const statusFlow: OrderStatus[] = [
  'requested', 'accepted', 'price-confirmed', 'shipped', 'received', 'payment-pending', 'payment-confirmed',
];

// ── Printable receipt HTML ──────────────────────────────────────────────────
function buildReceiptHtml(order: SupplierOrder): string {
  return `
    <!DOCTYPE html><html><head><meta charset="utf-8">
    <style>
      body { font-family: Arial, sans-serif; padding: 40px; color: #1a1a1a; max-width: 600px; margin: 0 auto; }
      .header { border-bottom: 2px solid #2D6A4F; padding-bottom: 16px; margin-bottom: 24px; }
      .title { font-size: 24px; font-weight: bold; color: #2D6A4F; }
      .subtitle { font-size: 13px; color: #666; margin-top: 4px; }
      .badge { display: inline-block; background: #2D6A4F22; color: #2D6A4F; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-top: 8px; }
      .section { margin-bottom: 20px; }
      .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #999; margin-bottom: 8px; }
      .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f0f0f0; }
      .row-label { color: #555; font-size: 13px; }
      .row-value { font-weight: 600; font-size: 13px; color: #1a1a1a; }
      .total-row { background: #2D6A4F12; padding: 12px 16px; border-radius: 8px; display: flex; justify-content: space-between; margin-top: 12px; }
      .total-label { font-size: 15px; color: #555; }
      .total-value { font-size: 20px; font-weight: bold; color: #2D6A4F; }
      .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #eee; font-size: 11px; color: #999; text-align: center; }
      @page { margin: 15mm; }
    </style></head><body>
    <div class="header">
      <div class="title">Payment Receipt</div>
      <div class="subtitle">Text Book Centre — Supplier Transaction</div>
      <div class="badge">✓ Payment Confirmed</div>
    </div>

    <div class="section">
      <div class="section-title">Order Details</div>
      <div class="row"><span class="row-label">Order ID</span><span class="row-value">${order.id}</span></div>
      <div class="row"><span class="row-label">Book Title</span><span class="row-value">${order.bookTitle}</span></div>
      <div class="row"><span class="row-label">Quantity</span><span class="row-value">${order.quantity} units</span></div>
      <div class="row"><span class="row-label">Unit Cost</span><span class="row-value">KES ${order.unitCost.toLocaleString('en-KE')}</span></div>
    </div>

    <div class="section">
      <div class="section-title">Supplier</div>
      <div class="row"><span class="row-label">Name</span><span class="row-value">${order.supplierName}</span></div>
    </div>

    <div class="section">
      <div class="section-title">Timeline</div>
      <div class="row"><span class="row-label">Order Placed</span><span class="row-value">${order.createdAt}</span></div>
      ${order.receivedAt ? `<div class="row"><span class="row-label">Goods Received</span><span class="row-value">${new Date(order.receivedAt).toLocaleDateString('en-KE')}</span></div>` : ''}
      ${order.paymentConfirmedAt ? `<div class="row"><span class="row-label">Payment Confirmed</span><span class="row-value">${new Date(order.paymentConfirmedAt).toLocaleDateString('en-KE')}</span></div>` : ''}
    </div>

    <div class="total-row">
      <span class="total-label">Total Paid</span>
      <span class="total-value">KES ${order.totalCost.toLocaleString('en-KE')}</span>
    </div>

    <div class="footer">
      Text Book Centre &mdash; Official Supplier Receipt &mdash; Generated ${new Date().toLocaleString('en-KE')}
    </div>
    </body></html>
  `;
}

// ── Screen ───────────────────────────────────────────────────────────────────
export default function SupplierOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    supplierOrders,
    acceptSupplierOrder,
    confirmSupplierOrderPrice,
    updateSupplierOrderStatus,
    markSupplierOrderReceived,
    markSupplierPaymentConfirmed,
  } = useApp();

  const role = user?.role;
  const isSupplier = role === 'supplier';
  const isInventory = role === 'inventory';

  // Filter orders relevant to this user — also guard against stale AsyncStorage records
  const visibleOrders = (isSupplier
    ? supplierOrders.filter(o => o.supplierId === user?.id)
    : supplierOrders
  ).filter(o => o && o.bookTitle); // safety guard against malformed records

  // Accept-order modal state (supplier)
  const [acceptingOrder, setAcceptingOrder] = useState<SupplierOrder | null>(null);
  const [acceptedPrice, setAcceptedPrice] = useState('');

  const handleAcceptOrder = () => {
    if (!acceptingOrder) return;
    const price = parseFloat(acceptedPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid', 'Please enter a valid price');
      return;
    }
    acceptSupplierOrder(acceptingOrder.id, price);
    setAcceptingOrder(null);
    Alert.alert(
      '✅ Order Accepted',
      `You accepted the order for "${acceptingOrder.bookTitle}" at KES ${price.toLocaleString('en-KE')} per unit.\n\nWaiting for inventory manager to confirm the price.`
    );
  };

  const handleConfirmPrice = (order: SupplierOrder) => {
    const diff = order.unitCost - order.suggestedUnitCost;
    const diffText = diff === 0
      ? 'The supplier accepted your suggested price.'
      : diff > 0
      ? `The supplier increased the price by KES ${diff.toLocaleString('en-KE')} per unit.`
      : `The supplier decreased the price by KES ${Math.abs(diff).toLocaleString('en-KE')} per unit.`;

    Alert.alert(
      'Confirm Agreed Price',
      `${order.bookTitle}\n\nYour suggested price: KES ${order.suggestedUnitCost.toLocaleString('en-KE')}/unit\nSupplier's price: KES ${order.unitCost.toLocaleString('en-KE')}/unit\n\n${diffText}\n\nNew total: ${formatKES(order.totalCost)}\n\nConfirm and proceed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Proceed',
          onPress: () => {
            confirmSupplierOrderPrice(order.id);
            Alert.alert('✅ Confirmed', `Price confirmed. The supplier will now ship the goods.`);
          },
        },
      ]
    );
  };

  const handleMarkShipped = (order: SupplierOrder) => {
    Alert.alert(
      'Mark as Shipped',
      `Confirm you have shipped "${order.bookTitle}" (${order.quantity} units)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Shipped',
          onPress: () => {
            updateSupplierOrderStatus(order.id, 'shipped');
            Alert.alert('✅ Shipped', 'The inventory manager will be notified to expect delivery.');
          },
        },
      ]
    );
  };

  const handleMarkReceived = (order: SupplierOrder) => {
    Alert.alert(
      'Mark as Received',
      `Confirm receipt of ${order.quantity} units of "${order.bookTitle}"?\n\nThis will automatically update your inventory stock and notify Finance to process payment.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Received',
          onPress: () => {
            markSupplierOrderReceived(order.id, user?.id ?? '', user?.name ?? 'Inventory Manager');
            Alert.alert(
              '✅ Received',
              `Stock updated. Finance has been notified to process the payment of ${formatKES(order.totalCost)} to ${order.supplierName}.`
            );
          },
        },
      ]
    );
  };

  const handleConfirmPayment = (order: SupplierOrder) => {
    Alert.alert(
      'Confirm Payment Received',
      `Confirm that you have received payment of ${formatKES(order.totalCost)} for "${order.bookTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Received',
          onPress: () => {
            markSupplierPaymentConfirmed(order.id);
            Alert.alert(
              '✅ Payment Confirmed',
              'Payment confirmed. You can now download the receipt.'
            );
          },
        },
      ]
    );
  };

  const handleDownloadReceipt = async (order: SupplierOrder) => {
    const html = buildReceiptHtml(order);
    try {
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('✅ Receipt', 'Receipt sent to print dialog.');
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Receipt — ${order.bookTitle}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('✅ Saved', `Receipt saved to: ${uri}`);
      }
    } catch (e: any) {
      Alert.alert('Error', `Could not generate receipt: ${e?.message ?? ''}`);
    }
  };

  const handlePrintSummary = async () => {
    const total = visibleOrders.reduce((s, o) => s + o.totalCost, 0);
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: #E67E22; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
        @page { margin: 20mm; }
      </style></head><body>
      <h1>Supplier Order Summary</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>Total Orders: ${visibleOrders.length}\nTotal Value: ${formatKESDecimal(total)}\n\n${statusFlow.map(s => `${statusConfig[s].label}: ${visibleOrders.filter(o => o.status === s).length}`).join('\n')}</pre>
      <div class="footer">Text Book Centre — Supplier Management</div>
      </body></html>
    `;
    try {
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Supplier Order Report', UTI: 'com.adobe.pdf' });
      } else {
        Alert.alert('✅ Saved', `Report saved to: ${uri}`);
      }
    } catch (e: any) {
      Alert.alert('Error', `Could not generate report: ${e?.message ?? ''}`);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Supplier Orders</Text>
        <TouchableOpacity onPress={handlePrintSummary} style={styles.printBtn}>
          <Download size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {visibleOrders.length === 0 && (
          <Text style={styles.emptyText}>No supplier orders found</Text>
        )}

        {visibleOrders.map(order => {
          const cfg = statusConfig[order.status] ?? statusConfig['requested'];
          const currentIdx = statusFlow.indexOf(order.status);
          const safeIdx = currentIdx === -1 ? 0 : currentIdx;
          const progress = ((safeIdx + 1) / statusFlow.length) * 100;

          const suggestedCost = order.suggestedUnitCost ?? order.unitCost ?? 0;
          const agreedCost = order.unitCost ?? 0;
          const priceDiff = agreedCost - suggestedCost;
          const priceAdjusted = priceDiff !== 0;

          return (
            <View key={order.id} style={styles.orderCard}>
              {/* Header row */}
              <View style={styles.orderHeader}>
                <Image source={{ uri: order.bookCover }} style={styles.orderCover} contentFit="cover" />
                <View style={styles.orderInfo}>
                  <Text style={styles.orderTitle} numberOfLines={1}>{order.bookTitle}</Text>
                  <Text style={styles.orderSupplier}>{order.supplierName}</Text>
                  <Text style={styles.orderQty}>
                    {order.quantity ?? 0} units @ {formatKESDecimal(order.unitCost ?? 0)}/unit
                  </Text>
                  {priceAdjusted && order.status !== 'requested' && (
                    <Text style={[styles.priceNote, { color: priceDiff > 0 ? '#C0392B' : '#2D6A4F' }]}>
                      {priceDiff > 0 ? '▲' : '▼'} Suggested: {formatKESDecimal(order.suggestedUnitCost ?? 0)}
                    </Text>
                  )}
                  <Text style={styles.orderTotal}>Total: {formatKES(order.totalCost ?? 0)}</Text>
                </View>
                <View style={[styles.orderBadge, { backgroundColor: cfg.color + '18' }]}>
                  {cfg.icon}
                  <Text style={[styles.orderBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: cfg.color }]} />
              </View>

              {/* Meta */}
              <View style={styles.orderMetaRow}>
                <Text style={styles.orderMeta}>Placed: {order.createdAt}</Text>
                {order.expectedDelivery && (
                  <Text style={styles.orderMeta}>ETA: {order.expectedDelivery}</Text>
                )}
                {order.receivedAt && (
                  <Text style={styles.orderMeta}>Received: {new Date(order.receivedAt).toLocaleDateString()}</Text>
                )}
              </View>

              {order.notes && (
                <Text style={styles.orderNotes}>📝 {order.notes}</Text>
              )}

              {/* ── Role-based action buttons ── */}

              {/* SUPPLIER: Accept order (requested) */}
              {isSupplier && order.status === 'requested' && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#8E44AD' }]}
                  onPress={() => {
                    setAcceptingOrder(order);
                    setAcceptedPrice(String(order.suggestedUnitCost));
                  }}
                >
                  <ThumbsUp size={15} color="#FFF" />
                  <Text style={styles.actionBtnText}>Accept & Set Price</Text>
                </TouchableOpacity>
              )}

              {/* INVENTORY: Confirm supplier's accepted price */}
              {isInventory && order.status === 'accepted' && (
                <View style={styles.priceConfirmBox}>
                  <View style={styles.priceConfirmRow}>
                    <View>
                      <Text style={styles.priceConfirmLabel}>Supplier Accepted Price</Text>
                      <Text style={styles.priceConfirmValue}>{formatKESDecimal(agreedCost)}/unit</Text>
                      <Text style={styles.priceConfirmTotal}>New Total: {formatKES(order.totalCost ?? 0)}</Text>
                    </View>
                    {priceAdjusted && (
                      <View style={[styles.priceDiffBadge, { backgroundColor: priceDiff > 0 ? '#C0392B18' : '#2D6A4F18' }]}>
                        <Text style={[styles.priceDiffText, { color: priceDiff > 0 ? '#C0392B' : '#2D6A4F' }]}>
                          {priceDiff > 0 ? '+' : ''}{priceDiff.toLocaleString('en-KE')}
                        </Text>
                        <Text style={[styles.priceDiffSub, { color: priceDiff > 0 ? '#C0392B' : '#2D6A4F' }]}>
                          {priceDiff > 0 ? 'increase' : 'decrease'}
                        </Text>
                      </View>
                    )}
                  </View>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#3B82F6' }]}
                    onPress={() => handleConfirmPrice(order)}
                  >
                    <ShieldCheck size={15} color="#FFF" />
                    <Text style={styles.actionBtnText}>Confirm Price & Proceed</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* INVENTORY: Waiting for supplier to accept */}
              {isInventory && order.status === 'requested' && (
                <View style={styles.waitingBanner}>
                  <Clock size={13} color="#E67E22" />
                  <Text style={styles.waitingText}>Awaiting supplier acceptance…</Text>
                </View>
              )}

              {/* SUPPLIER: Waiting for manager to confirm */}
              {isSupplier && order.status === 'accepted' && (
                <View style={styles.waitingBanner}>
                  <Clock size={13} color="#8E44AD" />
                  <Text style={styles.waitingText}>Awaiting manager price confirmation…</Text>
                </View>
              )}

              {/* SUPPLIER: Mark as shipped */}
              {isSupplier && order.status === 'price-confirmed' && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#2980B9' }]}
                  onPress={() => handleMarkShipped(order)}
                >
                  <Truck size={15} color="#FFF" />
                  <Text style={styles.actionBtnText}>Mark as Shipped</Text>
                </TouchableOpacity>
              )}

              {/* INVENTORY: Waiting for shipment */}
              {isInventory && order.status === 'price-confirmed' && (
                <View style={styles.waitingBanner}>
                  <Clock size={13} color="#3B82F6" />
                  <Text style={styles.waitingText}>Waiting for supplier to ship…</Text>
                </View>
              )}

              {/* INVENTORY: Mark as received */}
              {isInventory && order.status === 'shipped' && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#16A085' }]}
                  onPress={() => handleMarkReceived(order)}
                >
                  <Package size={15} color="#FFF" />
                  <Text style={styles.actionBtnText}>Mark as Received & Update Stock</Text>
                </TouchableOpacity>
              )}

              {/* SUPPLIER: Awaiting delivery confirmation */}
              {isSupplier && order.status === 'shipped' && (
                <View style={styles.waitingBanner}>
                  <Truck size={13} color="#2980B9" />
                  <Text style={styles.waitingText}>Goods shipped — awaiting delivery confirmation…</Text>
                </View>
              )}

              {/* BOTH: Awaiting finance payment */}
              {(order.status === 'received') && (
                <View style={[styles.waitingBanner, { backgroundColor: '#E67E2218', borderColor: '#E67E22' }]}>
                  <DollarSign size={13} color="#E67E22" />
                  <Text style={[styles.waitingText, { color: '#E67E22' }]}>
                    Awaiting Finance to process payment of {formatKES(order.totalCost ?? 0)}…
                  </Text>
                </View>
              )}

              {/* SUPPLIER: Confirm payment received */}
              {isSupplier && order.status === 'payment-pending' && (
                <View>
                  <View style={[styles.waitingBanner, { backgroundColor: '#2D6A4F18', borderColor: '#2D6A4F', marginBottom: 8 }]}>
                    <Banknote size={13} color="#2D6A4F" />
                    <Text style={[styles.waitingText, { color: '#2D6A4F' }]}>
                      Finance has processed payment of {formatKES(order.totalCost ?? 0)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#2D6A4F' }]}
                    onPress={() => handleConfirmPayment(order)}
                  >
                    <CheckCircle size={15} color="#FFF" />
                    <Text style={styles.actionBtnText}>Confirm Payment Received</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* INVENTORY: Payment pending, waiting for supplier */}
              {isInventory && order.status === 'payment-pending' && (
                <View style={[styles.waitingBanner, { backgroundColor: '#2D6A4F18', borderColor: '#2D6A4F' }]}>
                  <Banknote size={13} color="#2D6A4F" />
                  <Text style={[styles.waitingText, { color: '#2D6A4F' }]}>Finance paid — awaiting supplier confirmation…</Text>
                </View>
              )}

              {/* SUPPLIER: Payment confirmed — download receipt */}
              {isSupplier && order.status === 'payment-confirmed' && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#1B4332' }]}
                  onPress={() => handleDownloadReceipt(order)}
                >
                  <ReceiptText size={15} color="#FFF" />
                  <Text style={styles.actionBtnText}>Download / Print Receipt</Text>
                </TouchableOpacity>
              )}

              {/* INVENTORY: Order fully completed */}
              {isInventory && order.status === 'payment-confirmed' && (
                <View style={[styles.waitingBanner, { backgroundColor: '#2D6A4F18', borderColor: '#2D6A4F' }]}>
                  <CheckCircle size={13} color="#2D6A4F" />
                  <Text style={[styles.waitingText, { color: '#2D6A4F' }]}>Order complete — supplier confirmed payment receipt ✓</Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* ── Accept Order Modal (Supplier) ─────────────────────────────────── */}
      <Modal
        visible={!!acceptingOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setAcceptingOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Accept Order</Text>
              <TouchableOpacity onPress={() => setAcceptingOrder(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            {acceptingOrder && (
              <>
                <Text style={styles.modalBook}>{acceptingOrder.bookTitle}</Text>
                <Text style={styles.modalSub}>{acceptingOrder.quantity} units requested</Text>

                <View style={styles.modalPriceRow}>
                  <Text style={styles.modalPriceLabel}>Manager&apos;s suggested price</Text>
                  <Text style={styles.modalPriceValue}>{formatKESDecimal(acceptingOrder.suggestedUnitCost)}/unit</Text>
                </View>

                <Text style={styles.inputLabel}>Your Accepted Unit Price (KES)</Text>
                <TextInput
                  style={styles.input}
                  value={acceptedPrice}
                  onChangeText={setAcceptedPrice}
                  keyboardType="decimal-pad"
                  placeholder={`Suggested: ${acceptingOrder.suggestedUnitCost}`}
                  placeholderTextColor={Colors.textMuted}
                />

                {acceptedPrice && !isNaN(Number(acceptedPrice)) && (
                  <View style={styles.acceptTotalPreview}>
                    <Text style={styles.acceptTotalLabel}>New Total</Text>
                    <Text style={styles.acceptTotalValue}>
                      {formatKES(Number(acceptedPrice) * acceptingOrder.quantity)}
                    </Text>
                  </View>
                )}

                <Text style={styles.modalNote}>
                  You can accept the suggested price or adjust it. The inventory manager will review and confirm before you ship.
                </Text>

                <TouchableOpacity style={styles.acceptBtn} onPress={handleAcceptOrder}>
                  <ThumbsUp size={16} color="#FFF" />
                  <Text style={styles.acceptBtnText}>Accept & Confirm</Text>
                </TouchableOpacity>
              </>
            )}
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
  printBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 60 },

  // Order card
  orderCard: {
    backgroundColor: Colors.surface, borderRadius: 18, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  orderHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  orderCover: { width: 52, height: 72, borderRadius: 8 },
  orderInfo: { flex: 1, marginLeft: 12 },
  orderTitle: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  orderSupplier: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  orderQty: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  priceNote: { fontSize: 11, marginTop: 2 },
  orderTotal: { fontSize: 14, fontWeight: '700' as const, color: Colors.primary, marginTop: 3 },
  orderBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginLeft: 4,
  },
  orderBadgeText: { fontSize: 10, fontWeight: '600' as const },
  progressBar: {
    height: 5, borderRadius: 3, backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden', marginTop: 14,
  },
  progressFill: { height: '100%', borderRadius: 3 },
  orderMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  orderMeta: { fontSize: 11, color: Colors.textMuted },
  orderNotes: { fontSize: 12, color: Colors.textSecondary, marginTop: 8, fontStyle: 'italic' },

  // Action buttons
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 12, paddingVertical: 13, marginTop: 14,
  },
  actionBtnText: { fontSize: 14, fontWeight: '600' as const, color: '#FFFFFF' },

  // Price confirm box
  priceConfirmBox: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 12,
    padding: 14, marginTop: 14, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  priceConfirmRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  priceConfirmLabel: { fontSize: 12, color: Colors.textMuted },
  priceConfirmValue: { fontSize: 17, fontWeight: '700' as const, color: Colors.text, marginTop: 2 },
  priceConfirmTotal: { fontSize: 12, color: Colors.primary, marginTop: 2 },
  priceDiffBadge: { borderRadius: 8, padding: 10, alignItems: 'center' },
  priceDiffText: { fontSize: 15, fontWeight: '700' as const },
  priceDiffSub: { fontSize: 10, marginTop: 2 },

  // Waiting banner
  waitingBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surfaceAlt, borderRadius: 10,
    padding: 12, marginTop: 12, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  waitingText: { fontSize: 12, color: Colors.textSecondary, flex: 1 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 36,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  modalBook: { fontSize: 16, fontWeight: '600' as const, color: Colors.text },
  modalSub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  modalPriceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14, marginTop: 16,
  },
  modalPriceLabel: { fontSize: 12, color: Colors.textMuted },
  modalPriceValue: { fontSize: 16, fontWeight: '700' as const, color: Colors.text },
  inputLabel: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 20, marginBottom: 8 },
  input: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 14, fontSize: 16, color: Colors.text,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  acceptTotalPreview: {
    backgroundColor: Colors.primary + '12', borderRadius: 10, padding: 12, marginTop: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  acceptTotalLabel: { fontSize: 13, color: Colors.textSecondary },
  acceptTotalValue: { fontSize: 18, fontWeight: '700' as const, color: Colors.primary },
  modalNote: { fontSize: 12, color: Colors.textMuted, marginTop: 14, lineHeight: 18 },
  acceptBtn: {
    backgroundColor: '#8E44AD', borderRadius: 14, paddingVertical: 15,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginTop: 20,
  },
  acceptBtnText: { fontSize: 15, fontWeight: '600' as const, color: '#FFFFFF' },
});

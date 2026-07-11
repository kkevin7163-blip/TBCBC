import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, TrendingUp, TrendingDown, Download,
  ShoppingBag, Receipt, CheckCircle, Clock, AlertTriangle, Package, DollarSign, ClipboardList, Truck,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { FinancialTransaction, Order, OrderStatus } from '@/types';
import { hasPermission } from '@/config/roles';
import { formatKES, formatKESDecimal } from '@/utils/currency';

const statusOptions: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

const statusIcons: Record<OrderStatus, React.ReactNode> = {
  pending: <Clock size={12} color="#E67E22" />,
  confirmed: <Package size={12} color="#3B82F6" />,
  shipped: <Truck size={12} color="#2D6A4F" />,
  delivered: <CheckCircle size={12} color="#1B4332" />,
};

export default function FinanceScreen() {
  const insets = useSafeAreaInsets();
  const { user, orders, updatePaymentStatus, updateOrderStatus } = useAuth();
  const { transactions, updateTransactionStatus } = useApp();
  const [tab, setTab] = useState<'transactions' | 'payments' | 'orders' | 'suppliers' | 'disputes'>('transactions');
  const canManage = hasPermission(user?.role, 'manage-finance');

  // Guard — only finance role can view this
  if (user?.role !== 'finance') {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.notFound}>
          <DollarSign size={50} color={Colors.border} />
          <Text style={styles.notFoundText}>Finance access required</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const revenue = transactions.filter(t => t.type === 'revenue').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const refunds = transactions.filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
  const netProfit = revenue - expenses - refunds;
  const unpaidOrders = orders.filter(o => o.paymentStatus === 'unpaid');
  const disputedOrders = orders.filter(o => o.disputed);
  const pendingSupplierPayments = transactions.filter(t => t.type === 'supplier-payment' && t.status === 'pending');

  const handlePrint = async () => {
    const reportContent = `Monthly Financial Summary\n\nRevenue: ${formatKESDecimal(revenue)}\nExpenses: ${formatKESDecimal(expenses)}\nRefunds: ${formatKESDecimal(refunds)}\nNet Profit: ${formatKESDecimal(netProfit)}\n\nTotal Transactions: ${transactions.length}\nUnpaid Orders: ${unpaidOrders.length}\nDisputed Payments: ${disputedOrders.length}`;
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: #8E44AD; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
      </style></head><body>
      <h1>Financial Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${reportContent}</pre>
      <div class="footer">TBC Bookclub &mdash; Finance Report</div>
      </body></html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('\u2705 Downloaded', 'Financial report has been downloaded.');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Financial Report', UTI: 'com.adobe.pdf' });
        Alert.alert('\u2705 Downloaded', 'Financial report has been saved to your device.');
      } else {
        Alert.alert('\u2705 Saved', `Report saved to: ${uri}`);
      }
    } catch {
      Alert.alert('Error', 'Could not generate report. Please try again.');
    }
  };

  const handleMarkPaid = (order: Order) => {
    Alert.alert('Mark Paid', `Mark order #${order.id.slice(-6)} as paid (${formatKES(order.total)})?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Mark Paid', onPress: () => updatePaymentStatus(order.id, 'paid') },
    ]);
  };

  const handleUpdateOrder = (orderId: string, status: OrderStatus) => {
    updateOrderStatus(orderId, status);
    Alert.alert('Updated', `Order status updated to ${status}`);
  };

  const handleApproveSupplierPayment = (txnId: string, amount: number, desc: string) => {
    Alert.alert('Approve Supplier Payment', `Approve payment of ${formatKES(amount)} for:\n"${desc}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: () => updateTransactionStatus(txnId, 'completed') },
    ]);
  };

  const handleResolveDispute = (order: Order) => {
    Alert.alert(
      'Resolve Dispute',
      `Order #${order.id.slice(-6)}\nAmount: ${formatKES(order.total)}\n\nDispute: "${order.disputeReason}"\n\nMark this payment as resolved?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Resolved',
          onPress: () => {
            updatePaymentStatus(order.id, 'paid');
            Alert.alert('Resolved', 'Dispute has been marked as resolved and payment confirmed.');
          }
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Finance</Text>
        <TouchableOpacity onPress={handlePrint} style={styles.printBtn}>
          <Download size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Net Profit (Current Month)</Text>
        <Text style={[styles.summaryValue, { color: netProfit >= 0 ? '#2D6A4F' : '#C0392B' }]}>
          {netProfit >= 0 ? '+' : ''}{formatKESDecimal(netProfit)}
        </Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <TrendingUp size={16} color="#2D6A4F" />
            <Text style={styles.summaryItemValue}>{formatKES(revenue)}</Text>
            <Text style={styles.summaryItemLabel}>Revenue</Text>
          </View>
          <View style={styles.summaryItem}>
            <TrendingDown size={16} color="#E67E22" />
            <Text style={styles.summaryItemValue}>{formatKES(expenses)}</Text>
            <Text style={styles.summaryItemLabel}>Expenses</Text>
          </View>
          <View style={styles.summaryItem}>
            <TrendingDown size={16} color="#C0392B" />
            <Text style={styles.summaryItemValue}>{formatKES(refunds)}</Text>
            <Text style={styles.summaryItemLabel}>Refunds</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
        {( [
          { key: 'transactions', label: 'Transactions', icon: <Receipt size={15} color={tab === 'transactions' ? Colors.textLight : Colors.textSecondary} />, badge: undefined },
          { key: 'payments', label: 'Payments', icon: <ShoppingBag size={15} color={tab === 'payments' ? Colors.textLight : Colors.textSecondary} />, badge: unpaidOrders.length },
          { key: 'orders', label: 'Orders', icon: <ClipboardList size={15} color={tab === 'orders' ? Colors.textLight : Colors.textSecondary} />, badge: undefined },
          { key: 'suppliers', label: 'Suppliers', icon: <Package size={15} color={tab === 'suppliers' ? Colors.textLight : Colors.textSecondary} />, badge: pendingSupplierPayments.length },
          { key: 'disputes', label: 'Disputes', icon: <AlertTriangle size={15} color={tab === 'disputes' ? Colors.textLight : Colors.textSecondary} />, badge: disputedOrders.length },
        ] as Array<{ key: string; label: string; icon: React.ReactNode; badge: number | undefined }>).map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key as any)}
          >
            {t.icon}
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            {(t.badge ?? 0) > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{t.badge}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {tab === 'transactions' && (
          transactions.map(txn => <TransactionRow key={txn.id} txn={txn} />)
        )}

        {tab === 'payments' && (
          <>
            {unpaidOrders.length > 0 && (
              <Text style={styles.sectionLabel}>Unpaid Orders ({unpaidOrders.length})</Text>
            )}
            {orders.map(order => (
              <PaymentRow key={order.id} order={order} canManage={canManage} onMarkPaid={handleMarkPaid} />
            ))}
            {orders.length === 0 && <Text style={styles.emptyText}>No orders to display</Text>}
          </>
        )}

        {tab === 'orders' && (
          <>
            <Text style={styles.sectionLabel}>All Orders ({orders.length})</Text>
            {orders.length === 0 ? (
              <Text style={styles.emptyText}>No orders yet</Text>
            ) : (
              orders.map(order => (
                <View key={order.id} style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.listName}>#{order.id.slice(-6)}</Text>
                    <Text style={styles.listSub}>{order.userName}</Text>
                  </View>
                  <Text style={styles.orderTotal}>{formatKES(order.total)} · {order.items.length} item(s)</Text>
                  {order.disputed && (
                    <View style={styles.disputeAlert}>
                      <AlertTriangle size={12} color="#C0392B" />
                      <Text style={styles.disputeAlertText}>Payment Disputed</Text>
                    </View>
                  )}
                  <View style={styles.statusRow}>
                    {statusOptions.map(s => (
                      <TouchableOpacity
                        key={s}
                        style={[styles.statusChip, order.status === s && styles.statusChipActive]}
                        onPress={() => handleUpdateOrder(order.id, s)}
                      >
                        {statusIcons[s]}
                        <Text style={[styles.statusChipText, order.status === s && styles.statusChipTextActive]}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))
            )}
          </>
        )}

        {tab === 'suppliers' && (
          <>
            <Text style={styles.sectionLabel}>Pending Supplier Payments ({pendingSupplierPayments.length})</Text>
            {pendingSupplierPayments.map(txn => (
              <View key={txn.id} style={styles.supplierRow}>
                <View style={styles.supplierLeft}>
                  <Package size={18} color="#E67E22" />
                  <View>
                    <Text style={styles.supplierDesc} numberOfLines={2}>{txn.description}</Text>
                    <Text style={styles.supplierMeta}>{txn.date} · {txn.category.replace('-', ' ')}</Text>
                  </View>
                </View>
                <View style={styles.supplierRight}>
                  <Text style={styles.supplierAmount}>{formatKES(txn.amount)}</Text>
                  <TouchableOpacity
                    style={styles.approveBtn}
                    onPress={() => handleApproveSupplierPayment(txn.id, txn.amount, txn.description)}
                  >
                    <CheckCircle size={14} color="#FFFFFF" />
                    <Text style={styles.approveBtnText}>Approve</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {pendingSupplierPayments.length === 0 && (
              <Text style={styles.emptyText}>No pending supplier payments</Text>
            )}
          </>
        )}

        {tab === 'disputes' && (
          <>
            <Text style={styles.sectionLabel}>Disputed Payments ({disputedOrders.length})</Text>
            {disputedOrders.map(order => (
              <View key={order.id} style={styles.disputeRow}>
                <View style={styles.disputeHeader}>
                  <AlertTriangle size={16} color="#C0392B" />
                  <Text style={styles.disputeOrderId}>Order #{order.id.slice(-6)}</Text>
                  <Text style={styles.disputeAmount}>{formatKES(order.total)}</Text>
                </View>
                <Text style={styles.disputeCustomer}>{order.userName}</Text>
                <Text style={styles.disputeReason}>"{order.disputeReason}"</Text>
                <TouchableOpacity style={styles.resolveBtn} onPress={() => handleResolveDispute(order)}>
                  <CheckCircle size={14} color="#FFFFFF" />
                  <Text style={styles.resolveBtnText}>Mark Resolved</Text>
                </TouchableOpacity>
              </View>
            ))}
            {disputedOrders.length === 0 && (
              <Text style={styles.emptyText}>No disputed payments — all clear! ✓</Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function TransactionRow({ txn }: { txn: FinancialTransaction }) {
  const isRevenue = txn.type === 'revenue';
  const color = isRevenue ? '#2D6A4F' : txn.type === 'refund' ? '#C0392B' : '#E67E22';
  return (
    <View style={styles.txnRow}>
      <View style={[styles.txnIcon, { backgroundColor: color + '18' }]}>
        {isRevenue ? <TrendingUp size={16} color={color} /> : <TrendingDown size={16} color={color} />}
      </View>
      <View style={styles.txnInfo}>
        <Text style={styles.txnDesc} numberOfLines={1}>{txn.description}</Text>
        <Text style={styles.txnMeta}>{txn.date} · {txn.category.replace('-', ' ')}</Text>
      </View>
      <Text style={[styles.txnAmount, { color }]}>
        {isRevenue ? '+' : '-'}{formatKESDecimal(txn.amount)}
      </Text>
    </View>
  );
}

function PaymentRow({ order, canManage, onMarkPaid }: {
  order: Order;
  canManage: boolean;
  onMarkPaid: (order: Order) => void;
}) {
  const isPaid = order.paymentStatus === 'paid';
  const color = isPaid ? '#2D6A4F' : '#E67E22';
  return (
    <View style={styles.payRow}>
      <View style={styles.payLeft}>
        <Text style={styles.payOrderId}>#{order.id.slice(-6)}</Text>
        <Text style={styles.payCustomer}>{order.userName}</Text>
        <Text style={styles.payAmount}>{formatKES(order.total)}</Text>
        {order.disputed && (
          <View style={styles.disputeTag}>
            <AlertTriangle size={10} color="#C0392B" />
            <Text style={styles.disputeTagText}>Disputed</Text>
          </View>
        )}
      </View>
      <View style={styles.payRight}>
        {isPaid ? (
          <View style={[styles.payBadge, { backgroundColor: '#2D6A4F18' }]}>
            <CheckCircle size={14} color="#2D6A4F" />
            <Text style={[styles.payBadgeText, { color: '#2D6A4F' }]}>Paid</Text>
          </View>
        ) : (
          <View style={[styles.payBadge, { backgroundColor: '#E67E2218' }]}>
            <Clock size={14} color="#E67E22" />
            <Text style={[styles.payBadgeText, { color: '#E67E22' }]}>Unpaid</Text>
          </View>
        )}
        {canManage && !isPaid && (
          <TouchableOpacity style={styles.markPaidBtn} onPress={() => onMarkPaid(order)}>
            <Text style={styles.markPaidText}>Mark Paid</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFoundText: { fontSize: 18, color: Colors.textSecondary, fontWeight: '600' as const, marginTop: 16 },
  backLink: { fontSize: 15, color: Colors.primary, fontWeight: '500' as const, marginTop: 12 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.cardBorder,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  printBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  summaryCard: {
    margin: 24, backgroundColor: Colors.surface, borderRadius: 20,
    padding: 20, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  summaryLabel: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' as const },
  summaryValue: { fontSize: 34, fontWeight: '700' as const, marginTop: 4 },
  summaryRow: { flexDirection: 'row', marginTop: 16, gap: 12 },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryItemValue: { fontSize: 16, fontWeight: '700' as const, color: Colors.text, marginTop: 4 },
  summaryItemLabel: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  tabRow: { paddingHorizontal: 24, gap: 8, marginBottom: 16, paddingVertical: 4 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontSize: 13, fontWeight: '500' as const, color: Colors.textSecondary },
  tabTextActive: { color: Colors.textLight },
  tabBadge: { backgroundColor: '#C0392B', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeText: { fontSize: 10, fontWeight: '700' as const, color: '#FFFFFF' },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  sectionLabel: { fontSize: 14, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 10 },
  txnRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  txnIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txnInfo: { flex: 1 },
  txnDesc: { fontSize: 14, fontWeight: '500' as const, color: Colors.text },
  txnMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  txnAmount: { fontSize: 15, fontWeight: '700' as const },
  payRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    marginBottom: 8, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  payLeft: { flex: 1 },
  payOrderId: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  payCustomer: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  payAmount: { fontSize: 16, fontWeight: '700' as const, color: Colors.primary, marginTop: 4 },
  disputeTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  disputeTagText: { fontSize: 11, color: '#C0392B', fontWeight: '600' as const },
  payRight: { alignItems: 'flex-end', gap: 8 },
  payBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  payBadgeText: { fontSize: 11, fontWeight: '600' as const },
  markPaidBtn: { backgroundColor: Colors.primary, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  markPaidText: { fontSize: 12, fontWeight: '600' as const, color: Colors.textLight },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
  // Supplier rows
  supplierRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14,
    marginBottom: 8, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  supplierLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  supplierDesc: { fontSize: 14, fontWeight: '500' as const, color: Colors.text, flexShrink: 1 },
  supplierMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  supplierRight: { alignItems: 'flex-end', gap: 8, marginLeft: 10 },
  supplierAmount: { fontSize: 16, fontWeight: '700' as const, color: Colors.primary },
  approveBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#2D6A4F', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
  },
  approveBtnText: { fontSize: 12, fontWeight: '600' as const, color: '#FFFFFF' },
  // Dispute rows
  disputeRow: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: '#E57373',
  },
  disputeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  disputeOrderId: { fontSize: 14, fontWeight: '600' as const, color: Colors.text, flex: 1 },
  disputeAmount: { fontSize: 16, fontWeight: '700' as const, color: '#C0392B' },
  disputeCustomer: { fontSize: 12, color: Colors.textMuted, marginBottom: 6 },
  disputeReason: { fontSize: 13, color: Colors.text, fontStyle: 'italic', marginBottom: 12, lineHeight: 18 },
  resolveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#2D6A4F', borderRadius: 10, paddingVertical: 10,
  },
  resolveBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
  // Order Card styles (for redundant Orders Overview tab)
  orderCard: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listName: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  listSub: { fontSize: 12, color: Colors.textMuted },
  orderTotal: { fontSize: 13, color: Colors.primary, fontWeight: '600' as const, marginTop: 6 },
  disputeAlert: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#FDECEA', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
    marginTop: 6, alignSelf: 'flex-start',
  },
  disputeAlertText: { fontSize: 11, color: '#C0392B', fontWeight: '600' as const },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  statusChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.borderLight,
  },
  statusChipActive: { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
  statusChipText: { fontSize: 11, fontWeight: '500' as const, color: Colors.textMuted, textTransform: 'capitalize' as const },
  statusChipTextActive: { color: Colors.primary, fontWeight: '600' as const },
});

import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform,
  Modal, TextInput, KeyboardAvoidingView,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, TrendingUp, TrendingDown, Download,
  ShoppingBag, Receipt, CheckCircle, Clock, AlertTriangle, Package, DollarSign, ClipboardList, Truck, X,
  Smartphone, Building2,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { FinancialTransaction, Order, OrderStatus, SupplierOrder } from '@/types';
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
  const { user, orders, updatePaymentStatus, updateOrderStatus, resolveDispute, rejectOrderPayment } = useAuth();
  const {
    transactions, updateTransactionStatus, addTransaction,
    supplierOrders, markSupplierPaymentPending,
  } = useApp();
  const [tab, setTab] = useState<'transactions' | 'payments' | 'orders' | 'suppliers' | 'disputes'>('transactions');
  const [rejectingOrder, setRejectingOrder] = useState<Order | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const canManage = hasPermission(user?.role, 'manage-finance');

  // Supplier payment modal state
  const [payingSupplierOrder, setPayingSupplierOrder] = useState<SupplierOrder | null>(null);
  const [supplierPayMethod, setSupplierPayMethod] = useState<'mpesa' | 'bank'>('mpesa');
  const [supplierMpesaCode, setSupplierMpesaCode] = useState('');
  const [supplierBankName, setSupplierBankName] = useState('');
  const [supplierAccountName, setSupplierAccountName] = useState('');
  const [supplierAccountNumber, setSupplierAccountNumber] = useState('');
  const [mpesaCodeError, setMpesaCodeError] = useState('');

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

  const revenue = transactions.filter(t => t.type === 'revenue' && t.status === 'completed').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const refunds = transactions.filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
  const netProfit = revenue - expenses - refunds;
  const pendingConfirmationPayments = orders.filter(o => o.paymentStatus === 'pending-confirmation');
  // Unpaid orders are now hidden from Finance per request
  const disputedOrders = orders.filter(o => o.disputed);
  const pendingSupplierPayments = transactions.filter(t => t.type === 'supplier-payment' && t.status === 'pending');
  // Supplier orders that have been received but not yet paid (finance needs to act)
  const receivedAwaitingPayment = supplierOrders.filter(o => o.status === 'received');
  // Supplier orders where finance has paid, awaiting supplier confirmation
  const awaitingSupplierConfirmation = supplierOrders.filter(o => o.status === 'payment-pending');
  // Fully completed supplier payments
  const completedSupplierOrders = supplierOrders.filter(o => o.status === 'payment-confirmed');
  const supplierTabBadge = receivedAwaitingPayment.length;

  const handlePrint = async () => {
    const reportContent = `Monthly Financial Summary\n\nRevenue: ${formatKESDecimal(revenue)}\nExpenses: ${formatKESDecimal(expenses)}\nRefunds: ${formatKESDecimal(refunds)}\nNet Profit: ${formatKESDecimal(netProfit)}\n\nTotal Transactions: ${transactions.length}\nDisputed Payments: ${disputedOrders.length}`;
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        @media print {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #8E44AD; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
          @page { margin: 20mm; }
        }
        @media screen {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #8E44AD; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
        }
      </style></head><body>
      <h1>Financial Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${reportContent}</pre>
      <div class="footer">Text Book Centre &mdash; Finance Report</div>
      </body></html>
    `;
    try {
      if (Platform.OS === 'web') {
        try {
          await Print.printAsync({ html });
          Alert.alert('\u2705 Generated', 'Financial report was generated and sent to the print dialog.');
          return;
        } catch (_e) {
          Alert.alert('Error', 'Could not generate report. Please try again.');
          return;
        }
      } else {
        let uri: string | undefined;
        try {
          uri = (await Print.printToFileAsync({ html })).uri;
        } catch (_firstErr) {
          try {
            uri = (await Print.printToFileAsync({ html })).uri;
          } catch (secondErr) {
            console.log('printToFileAsync failed twice for finance report:', secondErr);
            throw secondErr;
          }
        }
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Financial Report', UTI: 'com.adobe.pdf' });
        } else {
          Alert.alert('\u2705 Saved', `Report saved to: ${uri}`);
        }
      }
    } catch (e: any) {
      const msg = e?.message ? ` (${e.message})` : '';
      Alert.alert('Error', `Could not generate report. Please try again.${msg}`);
    }
  };

  const handleMarkPaid = (order: Order) => {
    Alert.alert('Confirm Payment', `Confirm receipt of payment of ${formatKES(order.total)} for order #${order.id.slice(-6)}?`, [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Confirm', 
        onPress: () => {
          updatePaymentStatus(order.id, 'paid');
          // Find the pending transaction and mark it complete
          const txn = transactions.find(t => t.orderId === order.id && t.status === 'pending');
          if (txn) {
            updateTransactionStatus(txn.id, 'completed');
          } else {
            addTransaction({
              id: `txn-ord-${order.id}-${Date.now()}`,
              type: 'revenue',
              category: 'book-sales',
              description: `Payment for Order #${order.id.slice(-6)}`,
              amount: order.total,
              date: new Date().toISOString(),
              orderId: order.id,
              status: 'completed',
            });
          }
        } 
      },
    ]);
  };

  const handleRejectPaymentSubmit = () => {
    if (!rejectingOrder) return;
    if (!rejectionReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a rejection reason.');
      return;
    }
    rejectOrderPayment(rejectingOrder.id, rejectionReason.trim());
    const txn = transactions.find(t => t.orderId === rejectingOrder.id && t.status === 'pending');
    if (txn) {
      updateTransactionStatus(txn.id, 'failed');
    }
    setRejectingOrder(null);
    setRejectionReason('');
    Alert.alert('Payment Rejected', 'The payment submission has been rejected. The customer can submit a new payment.');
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

  /** Finance pays a supplier for a received order */
  const handlePaySupplier = (order: SupplierOrder) => {
    setPayingSupplierOrder(order);
    setSupplierPayMethod('mpesa');
    setSupplierMpesaCode('');
    setSupplierBankName('');
    setSupplierAccountName('');
    setSupplierAccountNumber('');
    setMpesaCodeError('');
  };

  const SUPPLIER_MPESA_REGEX = /^[A-Z0-9]{10,12}$/;
  // Must contain at least one letter AND at least one digit
  const hasBothLettersAndNumbers = (code: string) =>
    /[A-Z]/.test(code) && /[0-9]/.test(code);

  const handleConfirmSupplierPayment = () => {
    if (!payingSupplierOrder) return;

    if (supplierPayMethod === 'mpesa') {
      const code = supplierMpesaCode.trim().toUpperCase();
      if (!SUPPLIER_MPESA_REGEX.test(code)) {
        setMpesaCodeError('Transaction code must be 10–12 characters (letters and numbers only).');
        return;
      }
      if (!hasBothLettersAndNumbers(code)) {
        setMpesaCodeError('Transaction code must contain both letters and numbers (e.g. QGH7XKBN9R1).');
        return;
      }
      setMpesaCodeError('');
      proceedSupplierPayment(payingSupplierOrder, 'mpesa', code, undefined);
    } else {
      if (!supplierAccountName.trim() || !supplierAccountNumber.trim() || !supplierBankName.trim()) {
        Alert.alert('Missing Details', 'Please fill in all bank details (Bank Name, Account Name, Account Number).');
        return;
      }
      const bankDetails = `Bank: ${supplierBankName.trim()} | Account: ${supplierAccountName.trim()} | No: ${supplierAccountNumber.trim()}`;
      proceedSupplierPayment(payingSupplierOrder, 'bank', undefined, bankDetails);
    }
  };

  const proceedSupplierPayment = (
    order: SupplierOrder,
    method: 'mpesa' | 'bank',
    mpesaCode?: string,
    bankDetails?: string,
  ) => {
    const existingTxn = transactions.find(
      t => t.supplierId === order.supplierId &&
           t.type === 'supplier-payment' &&
           t.status === 'pending' &&
           t.description.includes(order.bookTitle)
    );
    const txnId = existingTxn?.id ?? `txn-sup-manual-${order.id}-${Date.now()}`;
    if (!existingTxn) {
      addTransaction({
        id: txnId,
        type: 'supplier-payment',
        category: 'inventory-purchase',
        description: `Supplier Payment — ${order.bookTitle} (${order.quantity ?? 0} units) from ${order.supplierName}`,
        amount: order.totalCost ?? 0,
        date: new Date().toISOString(),
        supplierId: order.supplierId,
        status: 'completed',
      });
    } else {
      updateTransactionStatus(txnId, 'completed');
    }
    markSupplierPaymentPending(order.id, txnId, { method, mpesaCode, bankDetails });
    setPayingSupplierOrder(null);
    const detail = method === 'mpesa'
      ? `M-Pesa code: ${mpesaCode}`
      : `Via bank transfer. ${bankDetails}`;
    Alert.alert(
      '✅ Payment Recorded',
      `Payment of ${formatKES(order.totalCost ?? 0)} to ${order.supplierName} has been recorded.\n\n${detail}\n\nThe supplier will confirm receipt.`
    );
  };

  const handleResolveDispute = (order: Order) => {
    Alert.alert(
      'Resolve Dispute',
      `Order #${order.id.slice(-6)}\nAmount: ${formatKES(order.total)}\n\nDispute: "${order.disputeReason}"\n\nHow was this dispute resolved?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'In Favor of Customer',
          onPress: () => {
            resolveDispute(order.id, 'in-favor');
            updatePaymentStatus(order.id, 'paid');
            Alert.alert('Resolved', 'Dispute resolved in favor of customer. Payment confirmed.');
          }
        },
        {
          text: 'Against Customer',
          onPress: () => {
            resolveDispute(order.id, 'against');
            Alert.alert('Resolved', 'Dispute resolved against customer. Original payment stands.');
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
          { key: 'payments', label: 'Payments', icon: <ShoppingBag size={15} color={tab === 'payments' ? Colors.textLight : Colors.textSecondary} />, badge: pendingConfirmationPayments.length },
          { key: 'orders', label: 'Orders', icon: <ClipboardList size={15} color={tab === 'orders' ? Colors.textLight : Colors.textSecondary} />, badge: undefined },
          { key: 'suppliers', label: 'Suppliers', icon: <Package size={15} color={tab === 'suppliers' ? Colors.textLight : Colors.textSecondary} />, badge: supplierTabBadge },
          { key: 'disputes', label: 'Disputes', icon: <AlertTriangle size={15} color={tab === 'disputes' ? Colors.textLight : Colors.textSecondary} />, badge: disputedOrders.length },
        ] as { key: string; label: string; icon: React.ReactNode; badge: number | undefined }[]).map(t => (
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
            {pendingConfirmationPayments.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Pending Confirmation ({pendingConfirmationPayments.length})</Text>
                {pendingConfirmationPayments.map(order => (
                  <PaymentRow key={order.id} order={order} canManage={canManage} onMarkPaid={handleMarkPaid} onRejectPaid={setRejectingOrder} />
                ))}
              </>
            )}
            {/* Unpaid orders section removed per requirements */}
            {orders.filter(o => o.paymentStatus === 'paid').length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Confirmed Payments</Text>
                {orders.filter(o => o.paymentStatus === 'paid').map(order => (
                  <PaymentRow key={order.id} order={order} canManage={canManage} onMarkPaid={handleMarkPaid} onRejectPaid={setRejectingOrder} />
                ))}
              </>
            )}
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
            {/* ── Section 1: Received orders awaiting payment ── */}
            {receivedAwaitingPayment.length > 0 && (
              <>
                <View style={styles.supplierSectionHeader}>
                  <View style={styles.supplierSectionDot} />
                  <Text style={styles.sectionLabel}>Awaiting Payment ({receivedAwaitingPayment.length})</Text>
                </View>
                {receivedAwaitingPayment.map(order => (
                  <View key={order.id} style={[styles.supplierOrderCard, { borderLeftColor: '#E67E22' }]}>
                    <View style={styles.supplierOrderTop}>
                      <View style={styles.supplierOrderLeft}>
                        <Text style={styles.supplierOrderBook} numberOfLines={1}>{order.bookTitle}</Text>
                        <Text style={styles.supplierOrderMeta}>{order.supplierName}</Text>
                        <Text style={styles.supplierOrderMeta}>{order.quantity ?? 0} units @ {formatKESDecimal(order.unitCost ?? 0)}</Text>
                        <Text style={styles.supplierOrderDate}>Received: {order.receivedAt ? new Date(order.receivedAt).toLocaleDateString() : '—'}</Text>
                      </View>
                      <View style={styles.supplierOrderRight}>
                        <Text style={styles.supplierOrderAmount}>{formatKES(order.totalCost ?? 0)}</Text>
                        <View style={[styles.supplierStatusBadge, { backgroundColor: '#E67E2218' }]}>
                          <Clock size={10} color="#E67E22" />
                          <Text style={[styles.supplierStatusText, { color: '#E67E22' }]}>Unpaid</Text>
                        </View>
                      </View>
                    </View>
                    {canManage && (
                      <TouchableOpacity
                        style={styles.paySupplierBtn}
                        onPress={() => handlePaySupplier(order)}
                      >
                        <DollarSign size={14} color="#FFFFFF" />
                        <Text style={styles.paySupplierBtnText}>Pay Supplier {formatKES(order.totalCost ?? 0)}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </>
            )}

            {/* ── Section 2: Paid, awaiting supplier confirmation ── */}
            {awaitingSupplierConfirmation.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Awaiting Supplier Confirmation ({awaitingSupplierConfirmation.length})</Text>
                {awaitingSupplierConfirmation.map(order => (
                  <View key={order.id} style={[styles.supplierOrderCard, { borderLeftColor: '#3B82F6' }]}>
                    <View style={styles.supplierOrderTop}>
                      <View style={styles.supplierOrderLeft}>
                        <Text style={styles.supplierOrderBook} numberOfLines={1}>{order.bookTitle}</Text>
                        <Text style={styles.supplierOrderMeta}>{order.supplierName}</Text>
                        <Text style={styles.supplierOrderMeta}>{order.quantity ?? 0} units</Text>
                      </View>
                      <View style={styles.supplierOrderRight}>
                        <Text style={styles.supplierOrderAmount}>{formatKES(order.totalCost ?? 0)}</Text>
                        <View style={[styles.supplierStatusBadge, { backgroundColor: '#3B82F618' }]}>
                          <Clock size={10} color="#3B82F6" />
                          <Text style={[styles.supplierStatusText, { color: '#3B82F6' }]}>Paid</Text>
                        </View>
                      </View>
                    </View>
                    <Text style={styles.supplierWaitNote}>Payment sent — waiting for supplier to confirm receipt</Text>
                  </View>
                ))}
              </>
            )}

            {/* ── Section 3: Completed ── */}
            {completedSupplierOrders.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Completed ({completedSupplierOrders.length})</Text>
                {completedSupplierOrders.map(order => (
                  <View key={order.id} style={[styles.supplierOrderCard, { borderLeftColor: '#2D6A4F' }]}>
                    <View style={styles.supplierOrderTop}>
                      <View style={styles.supplierOrderLeft}>
                        <Text style={styles.supplierOrderBook} numberOfLines={1}>{order.bookTitle}</Text>
                        <Text style={styles.supplierOrderMeta}>{order.supplierName} · {order.quantity ?? 0} units</Text>
                        {order.paymentConfirmedAt && (
                          <Text style={styles.supplierOrderDate}>Confirmed: {new Date(order.paymentConfirmedAt).toLocaleDateString()}</Text>
                        )}
                      </View>
                      <View style={styles.supplierOrderRight}>
                        <Text style={[styles.supplierOrderAmount, { color: '#2D6A4F' }]}>{formatKES(order.totalCost ?? 0)}</Text>
                        <View style={[styles.supplierStatusBadge, { backgroundColor: '#2D6A4F18' }]}>
                          <CheckCircle size={10} color="#2D6A4F" />
                          <Text style={[styles.supplierStatusText, { color: '#2D6A4F' }]}>Done</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </>
            )}

            {/* ── Legacy pending transactions (non-order-linked) ── */}
            {pendingSupplierPayments.filter(t => !supplierOrders.some(o => o.paymentTransactionId === t.id)).length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Other Pending Payments</Text>
                {pendingSupplierPayments
                  .filter(t => !supplierOrders.some(o => o.paymentTransactionId === t.id))
                  .map(txn => (
                    <View key={txn.id} style={styles.supplierRow}>
                      <View style={styles.supplierLeft}>
                        <Package size={18} color="#E67E22" />
                        <View>
                          <Text style={styles.supplierDesc} numberOfLines={2}>{txn.description}</Text>
                          <Text style={styles.supplierMeta}>{new Date(txn.date).toLocaleDateString()} · {txn.category.replace('-', ' ')}</Text>
                        </View>
                      </View>
                      <View style={styles.supplierRight}>
                        <Text style={styles.supplierAmount}>{formatKES(txn.amount)}</Text>
                        {canManage && (
                          <TouchableOpacity
                            style={styles.approveBtn}
                            onPress={() => handleApproveSupplierPayment(txn.id, txn.amount, txn.description)}
                          >
                            <CheckCircle size={14} color="#FFFFFF" />
                            <Text style={styles.approveBtnText}>Approve</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))}
              </>
            )}

            {receivedAwaitingPayment.length === 0 && awaitingSupplierConfirmation.length === 0 &&
             completedSupplierOrders.length === 0 && pendingSupplierPayments.length === 0 && (
              <Text style={styles.emptyText}>No supplier payments — all clear! ✓</Text>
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
                <Text style={styles.disputeReason}>&quot;{order.disputeReason}&quot;</Text>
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

      {/* Reject Payment Modal */}
      <Modal visible={!!rejectingOrder} transparent animationType="fade" onRequestClose={() => setRejectingOrder(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reject Payment</Text>
              <TouchableOpacity onPress={() => setRejectingOrder(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>
              Order #{rejectingOrder?.id.slice(-6)} — {formatKES(rejectingOrder?.total ?? 0)}
            </Text>
            <Text style={styles.modalLabel}>Reason for Rejection:</Text>
            <TextInput
              style={styles.textArea}
              placeholder="e.g. Transaction code not found, amount mismatch, etc."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={rejectionReason}
              onChangeText={setRejectionReason}
              textAlignVertical="top"
            />
            <TouchableOpacity style={styles.submitBtn} onPress={handleRejectPaymentSubmit}>
              <Text style={styles.submitBtnText}>Confirm Rejection</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Pay Supplier Modal */}
      <Modal
        visible={!!payingSupplierOrder}
        transparent
        animationType="slide"
        onRequestClose={() => setPayingSupplierOrder(null)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { maxHeight: '90%' }]}>
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Header */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Pay Supplier</Text>
                  <TouchableOpacity onPress={() => setPayingSupplierOrder(null)}>
                    <X size={22} color={Colors.text} />
                  </TouchableOpacity>
                </View>

                {/* Order summary */}
                <View style={styles.paySupplierSummary}>
                  <Text style={styles.paySupplierBook} numberOfLines={2}>
                    {payingSupplierOrder?.bookTitle}
                  </Text>
                  <Text style={styles.paySupplierMeta}>
                    {payingSupplierOrder?.supplierName} · {payingSupplierOrder?.quantity ?? 0} units
                  </Text>
                  <Text style={styles.paySupplierAmount}>
                    {formatKES(payingSupplierOrder?.totalCost ?? 0)}
                  </Text>
                </View>

                {/* Payment method tabs */}
                <Text style={styles.modalLabel}>Select Payment Method:</Text>
                <View style={styles.payMethodRow}>
                  <TouchableOpacity
                    style={[styles.payMethodTab, supplierPayMethod === 'mpesa' && styles.payMethodTabActive]}
                    onPress={() => { setSupplierPayMethod('mpesa'); setMpesaCodeError(''); }}
                  >
                    <Smartphone size={16} color={supplierPayMethod === 'mpesa' ? '#FFFFFF' : Colors.textSecondary} />
                    <Text style={[styles.payMethodTabText, supplierPayMethod === 'mpesa' && styles.payMethodTabTextActive]}>
                      M-Pesa
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.payMethodTab, supplierPayMethod === 'bank' && styles.payMethodTabActive]}
                    onPress={() => { setSupplierPayMethod('bank'); setMpesaCodeError(''); }}
                  >
                    <Building2 size={16} color={supplierPayMethod === 'bank' ? '#FFFFFF' : Colors.textSecondary} />
                    <Text style={[styles.payMethodTabText, supplierPayMethod === 'bank' && styles.payMethodTabTextActive]}>
                      Bank Transfer
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* M-Pesa fields */}
                {supplierPayMethod === 'mpesa' && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.modalLabel}>M-Pesa Transaction Code:</Text>
                    <Text style={styles.modalHint}>
                      Enter the M-Pesa confirmation code (must contain both letters and numbers, e.g. QGH7XKBN9R1)
                    </Text>
                    <TextInput
                      style={[styles.modalInput, mpesaCodeError ? styles.modalInputError : null]}
                      placeholder="e.g. QGH7XKBN9R1"
                      placeholderTextColor={Colors.textMuted}
                      value={supplierMpesaCode}
                      onChangeText={v => { setSupplierMpesaCode(v.toUpperCase()); setMpesaCodeError(''); }}
                      autoCapitalize="characters"
                      maxLength={12}
                    />
                    {!!mpesaCodeError && (
                      <View style={styles.errorRow}>
                        <AlertTriangle size={13} color="#C0392B" />
                        <Text style={styles.errorText}>{mpesaCodeError}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Bank fields */}
                {supplierPayMethod === 'bank' && (
                  <View style={{ marginTop: 12, gap: 10 }}>
                    <Text style={styles.modalLabel}>Bank Transfer Details:</Text>
                    <View>
                      <Text style={styles.modalFieldLabel}>Bank Name</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. Equity Bank, KCB, Co-op Bank"
                        placeholderTextColor={Colors.textMuted}
                        value={supplierBankName}
                        onChangeText={setSupplierBankName}
                      />
                    </View>
                    <View>
                      <Text style={styles.modalFieldLabel}>Account Name</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Account holder name"
                        placeholderTextColor={Colors.textMuted}
                        value={supplierAccountName}
                        onChangeText={setSupplierAccountName}
                      />
                    </View>
                    <View>
                      <Text style={styles.modalFieldLabel}>Account Number</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="e.g. 0123456789"
                        placeholderTextColor={Colors.textMuted}
                        value={supplierAccountNumber}
                        onChangeText={setSupplierAccountNumber}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                )}

                <TouchableOpacity style={[styles.submitBtn, { marginTop: 20 }]} onPress={handleConfirmSupplierPayment}>
                  <Text style={styles.submitBtnText}>
                    {supplierPayMethod === 'mpesa' ? 'Record M-Pesa Payment' : 'Record Bank Transfer'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

function PaymentRow({ order, canManage, onMarkPaid, onRejectPaid }: {
  order: Order;
  canManage: boolean;
  onMarkPaid: (order: Order) => void;
  onRejectPaid: (order: Order) => void;
}) {
  const isPaid = order.paymentStatus === 'paid';
  const isPending = order.paymentStatus === 'pending-confirmation';
  const statusColor = isPaid ? '#2D6A4F' : isPending ? '#E67E22' : '#C0392B';
  return (
    <View style={styles.payRow}>
      <View style={styles.payLeft}>
        <Text style={styles.payOrderId}>#{order.id.slice(-6)}</Text>
        <Text style={styles.payCustomer}>{order.userName}</Text>
        <Text style={styles.payAmount}>{formatKES(order.total)}</Text>
        {order.paymentMethod && (
          <Text style={styles.payMethodText}>
            Method: {order.paymentMethod === 'mpesa' ? `M-Pesa (${order.mpesaCode})` : `Card (**** ${order.cardLast4})`}
          </Text>
        )}
        {order.disputed && (
          <View style={styles.disputeTag}>
            <AlertTriangle size={10} color="#C0392B" />
            <Text style={styles.disputeTagText}>Disputed</Text>
          </View>
        )}
      </View>
      <View style={styles.payRight}>
        <View style={[styles.payBadge, { backgroundColor: statusColor + '18' }]}>
          {isPaid ? (
            <CheckCircle size={14} color={statusColor} />
          ) : (
            <Clock size={14} color={statusColor} />
          )}
          <Text style={[styles.payBadgeText, { color: statusColor }]}>
            {order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'pending-confirmation' ? 'Pending Confirm' : 'Unpaid'}
          </Text>
        </View>
        {canManage && !isPaid && (
          <View style={{ gap: 6, marginTop: 8 }}>
            <TouchableOpacity style={styles.markPaidBtn} onPress={() => onMarkPaid(order)}>
              <Text style={styles.markPaidText}>Confirm Payment</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.markPaidBtn, { backgroundColor: '#C0392B', marginTop: 0 }]} onPress={() => onRejectPaid(order)}>
              <Text style={styles.markPaidText}>Reject Payment</Text>
            </TouchableOpacity>
          </View>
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
  // New supplier order card styles
  supplierSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  supplierSectionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E67E22' },
  supplierOrderCard: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
    borderLeftWidth: 4,
  },
  supplierOrderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  supplierOrderLeft: { flex: 1, marginRight: 12 },
  supplierOrderBook: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  supplierOrderMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  supplierOrderDate: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  supplierOrderRight: { alignItems: 'flex-end', gap: 6 },
  supplierOrderAmount: { fontSize: 16, fontWeight: '700' as const, color: Colors.primary },
  supplierStatusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  supplierStatusText: { fontSize: 11, fontWeight: '600' as const },
  paySupplierBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#E67E22', borderRadius: 10, paddingVertical: 12, marginTop: 12,
  },
  paySupplierBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
  supplierWaitNote: { fontSize: 11, color: Colors.textMuted, marginTop: 10, fontStyle: 'italic' },
  payMethodText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' as const, marginTop: 4 },
  // Modal shared styles
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end', alignItems: 'center',
  },
  modalCard: {
    backgroundColor: Colors.surface, borderRadius: 24, padding: 24,
    width: '100%', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  modalSubtitle: { fontSize: 14, color: Colors.textMuted, marginBottom: 16 },
  modalLabel: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 6, marginTop: 4 },
  modalFieldLabel: { fontSize: 12, fontWeight: '500' as const, color: Colors.textSecondary, marginBottom: 4 },
  modalHint: { fontSize: 11, color: Colors.textMuted, marginBottom: 8, lineHeight: 15 },
  modalInput: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 10, borderWidth: 1,
    borderColor: Colors.cardBorder, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: Colors.text,
  },
  modalInputError: { borderColor: '#C0392B' },
  textArea: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 10, borderWidth: 1,
    borderColor: Colors.cardBorder, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: Colors.text, minHeight: 90,
  },
  submitBtn: {
    backgroundColor: Colors.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  submitBtnText: { fontSize: 15, fontWeight: '700' as const, color: Colors.textLight },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  errorText: { fontSize: 12, color: '#C0392B', flex: 1 },
  // Pay supplier modal specifics
  paySupplierSummary: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, padding: 14, marginBottom: 16,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  paySupplierBook: { fontSize: 15, fontWeight: '700' as const, color: Colors.text },
  paySupplierMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 3 },
  paySupplierAmount: { fontSize: 22, fontWeight: '800' as const, color: Colors.primary, marginTop: 6 },
  payMethodRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  payMethodTab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 10,
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  payMethodTabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  payMethodTabText: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary },
  payMethodTabTextActive: { color: '#FFFFFF' },
});

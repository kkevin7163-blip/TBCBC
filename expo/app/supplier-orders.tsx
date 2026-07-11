import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Package, Clock, Truck, CheckCircle, Download,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { SupplierOrder } from '@/types';
import { hasPermission } from '@/config/roles';
import { formatKES, formatKESDecimal } from '@/utils/currency';

const statusConfig: Record<SupplierOrder['status'], { color: string; label: string; icon: React.ReactNode }> = {
  'requested': { color: '#E67E22', label: 'Requested', icon: <Clock size={14} color="#E67E22" /> },
  'confirmed': { color: '#3B82F6', label: 'Confirmed', icon: <Package size={14} color="#3B82F6" /> },
  'shipped': { color: '#2980B9', label: 'Shipped', icon: <Truck size={14} color="#2980B9" /> },
  'received': { color: '#2D6A4F', label: 'Received', icon: <CheckCircle size={14} color="#2D6A4F" /> },
};

const statusFlow: SupplierOrder['status'][] = ['requested', 'confirmed', 'shipped', 'received'];

export default function SupplierOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { supplierOrders, updateSupplierOrderStatus } = useApp();
  const canManage = hasPermission(user?.role, 'manage-supplier-orders') || user?.role === 'supplier';

  const handleAdvance = (order: SupplierOrder) => {
    const currentIdx = statusFlow.indexOf(order.status);
    if (currentIdx >= statusFlow.length - 1) return;
    const nextStatus = statusFlow[currentIdx + 1];
    Alert.alert(
      'Update Order',
      `Advance "${order.bookTitle}" from ${order.status} to ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Update', onPress: () => updateSupplierOrderStatus(order.id, nextStatus) },
      ]
    );
  };

  const handlePrint = async () => {
    const total = supplierOrders.reduce((s, o) => s + o.totalCost, 0);
    const summaryText = `Total Orders: ${supplierOrders.length}\nTotal Value: ${formatKESDecimal(total)}\n\nRequested: ${supplierOrders.filter(o => o.status === 'requested').length}\nConfirmed: ${supplierOrders.filter(o => o.status === 'confirmed').length}\nShipped: ${supplierOrders.filter(o => o.status === 'shipped').length}\nReceived: ${supplierOrders.filter(o => o.status === 'received').length}`;
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: #E67E22; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
      </style></head><body>
      <h1>Supplier Order Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${summaryText}</pre>
      <div class="footer">TBC Bookclub &mdash; Supplier Management</div>
      </body></html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('✅ Downloaded', 'Supplier order report has been downloaded.');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Supplier Order Report', UTI: 'com.adobe.pdf' });
        Alert.alert('✅ Downloaded', 'Supplier order report has been saved to your device.');
      } else {
        Alert.alert('✅ Saved', `Report saved to: ${uri}`);
      }
    } catch {
      Alert.alert('Error', 'Could not generate report. Please try again.');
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
        <TouchableOpacity onPress={handlePrint} style={styles.printBtn}>
          <Download size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {supplierOrders.map(order => {
          const config = statusConfig[order.status];
          const currentIdx = statusFlow.indexOf(order.status);
          const progress = ((currentIdx + 1) / statusFlow.length) * 100;
          return (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Image source={{ uri: order.bookCover }} style={styles.orderCover} contentFit="cover" />
                <View style={styles.orderInfo}>
                  <Text style={styles.orderTitle} numberOfLines={1}>{order.bookTitle}</Text>
                  <Text style={styles.orderSupplier}>{order.supplierName}</Text>
                  <Text style={styles.orderQty}>{order.quantity} units @ {formatKESDecimal(order.unitCost)}/unit</Text>
                  <Text style={styles.orderTotal}>Total: {formatKES(order.totalCost)}</Text>
                </View>
                <View style={[styles.orderBadge, { backgroundColor: config.color + '18' }]}>
                  {config.icon}
                  <Text style={[styles.orderBadgeText, { color: config.color }]}>{config.label}</Text>
                </View>
              </View>

              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: config.color }]} />
              </View>

              <View style={styles.orderMetaRow}>
                <Text style={styles.orderMeta}>Created: {order.createdAt}</Text>
                {order.expectedDelivery && (
                  <Text style={styles.orderMeta}>ETA: {order.expectedDelivery}</Text>
                )}
              </View>

              {canManage && order.status !== 'received' && (
                <TouchableOpacity style={styles.advanceBtn} onPress={() => handleAdvance(order)}>
                  <Text style={styles.advanceBtnText}>
                    Advance to {statusConfig[statusFlow[currentIdx + 1]].label}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
        {supplierOrders.length === 0 && (
          <Text style={styles.emptyText}>No supplier orders</Text>
        )}
      </ScrollView>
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
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  orderCard: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 16,
    marginBottom: 14, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  orderHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  orderCover: { width: 50, height: 70, borderRadius: 6 },
  orderInfo: { flex: 1, marginLeft: 12 },
  orderTitle: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  orderSupplier: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  orderQty: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
  orderTotal: { fontSize: 14, fontWeight: '700' as const, color: Colors.primary, marginTop: 2 },
  orderBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  orderBadgeText: { fontSize: 11, fontWeight: '600' as const },
  progressBar: {
    height: 6, borderRadius: 3, backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden', marginTop: 14,
  },
  progressFill: { height: '100%', borderRadius: 3 },
  orderMetaRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
  orderMeta: { fontSize: 12, color: Colors.textMuted },
  advanceBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12,
    alignItems: 'center', marginTop: 14,
  },
  advanceBtnText: { fontSize: 14, fontWeight: '600' as const, color: Colors.textLight },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
});

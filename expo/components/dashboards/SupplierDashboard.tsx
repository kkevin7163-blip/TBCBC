import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Truck, Package, Clock, CheckCircle, FileText, Boxes,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { SupplierOrder } from '@/types';
import { formatKES, formatKESDecimal } from '@/utils/currency';

const statusConfig: Record<SupplierOrder['status'], { color: string; label: string }> = {
  'requested': { color: '#E67E22', label: 'Requested' },
  'confirmed': { color: '#3B82F6', label: 'Confirmed' },
  'shipped': { color: '#2980B9', label: 'Shipped' },
  'received': { color: '#2D6A4F', label: 'Received' },
};

export default function SupplierDashboard() {
  const { user } = useAuth();
  const { supplierOrders } = useApp();

  const requested = supplierOrders.filter(o => o.status === 'requested');
  const confirmed = supplierOrders.filter(o => o.status === 'confirmed');
  const shipped = supplierOrders.filter(o => o.status === 'shipped');
  const received = supplierOrders.filter(o => o.status === 'received');
  const totalValue = supplierOrders.reduce((s, o) => s + o.totalCost, 0);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Supplier"
        userName={user?.name ?? 'Supplier'}
        roleColor="#E67E22"
        icon={<Truck size={18} color="#E67E22" />}
      />

      <View style={styles.statsGrid}>
        <StatTile
          label="New Orders"
          value={requested.length}
          icon={<Clock size={20} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/supplier-orders')}
        />
        <StatTile
          label="In Transit"
          value={shipped.length}
          icon={<Truck size={20} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/supplier-orders')}
        />
        <StatTile
          label="Delivered"
          value={received.length}
          icon={<CheckCircle size={20} color="#2D6A4F" />}
          color="#2D6A4F"
        />
      </View>

      <View style={styles.valueCard}>
        <Text style={styles.valueLabel}>Total Order Value</Text>
        <Text style={styles.valueAmount}>{formatKES(totalValue)}</Text>
        <Text style={styles.valueSub}>{supplierOrders.length} orders from TBC Bookclub</Text>
      </View>

      <DashboardSection
        title="Active Orders"
        action={{ label: 'View All', onPress: () => router.push('/supplier-orders') }}
      >
        {[...requested, ...confirmed, ...shipped].slice(0, 4).map((order) => (
          <SupplierOrderCard key={order.id} order={order} />
        ))}
        {requested.length === 0 && confirmed.length === 0 && shipped.length === 0 && (
          <Text style={styles.emptyText}>No active orders</Text>
        )}
      </DashboardSection>

      <DashboardSection title="Quick Actions">
        <ActionCard
          title="Manage Orders"
          subtitle="Confirm, ship, and update order statuses"
          icon={<Package size={24} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/supplier-orders')}
          badge={`${supplierOrders.length}`}
        />
        <ActionCard
          title="Delivery History"
          subtitle="View completed and received orders"
          icon={<CheckCircle size={24} color="#2D6A4F" />}
          color="#2D6A4F"
          onPress={() => router.push('/supplier-orders')}
        />
        <ActionCard
          title="Print Reports"
          subtitle="Generate supply order reports"
          icon={<FileText size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/reports')}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function SupplierOrderCard({ order }: { order: SupplierOrder }) {
  const config = statusConfig[order.status];
  return (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() => router.push('/supplier-orders')}
      activeOpacity={0.9}
    >
      <Image source={{ uri: order.bookCover }} style={styles.orderCover} contentFit="cover" />
      <View style={styles.orderInfo}>
        <Text style={styles.orderTitle} numberOfLines={1}>{order.bookTitle}</Text>
        <Text style={styles.orderMeta}>Qty: {order.quantity} x {formatKESDecimal(order.unitCost)}</Text>
        <Text style={styles.orderTotal}>Total: {formatKES(order.totalCost)}</Text>
        {order.expectedDelivery && (
          <Text style={styles.orderETA}>ETA: {order.expectedDelivery}</Text>
        )}
      </View>
      <View style={[styles.orderBadge, { backgroundColor: config.color + '18' }]}>
        <Text style={[styles.orderBadgeText, { color: config.color }]}>{config.label}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 16,
  },
  valueCard: {
    marginHorizontal: 24,
    backgroundColor: '#E67E22',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
  },
  valueLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500' as const,
  },
  valueAmount: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    marginTop: 4,
  },
  valueSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 6,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  orderCover: {
    width: 40,
    height: 56,
    borderRadius: 6,
  },
  orderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  orderTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  orderMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  orderTotal: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600' as const,
    marginTop: 2,
  },
  orderETA: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  orderBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  orderBadgeText: {
    fontSize: 10,
    fontWeight: '600' as const,
  },
});

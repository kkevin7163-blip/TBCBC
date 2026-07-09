import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Package, AlertTriangle, CheckCircle, XCircle, FileText,
  Boxes, TrendingDown, Edit3, BookOpen, BookMarked,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { InventoryRecord } from '@/types';

export default function InventoryDashboard() {
  const { user } = useAuth();
  const { inventory, borrowRequests } = useApp();

  const inStock = inventory.filter(i => i.status === 'in-stock').length;
  const lowStock = inventory.filter(i => i.status === 'low-stock').length;
  const outOfStock = inventory.filter(i => i.status === 'out-of-stock').length;
  const totalUnits = inventory.reduce((s, i) => s + i.currentStock, 0);

  const needsAttention = inventory.filter(i => i.status === 'low-stock' || i.status === 'out-of-stock');

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Inventory Manager"
        userName={user?.name ?? 'Inventory'}
        roleColor="#16A085"
        icon={<Package size={18} color="#16A085" />}
      />

      <View style={styles.statsGrid}>
        <StatTile
          label="In Stock"
          value={inStock}
          icon={<CheckCircle size={20} color="#2D6A4F" />}
          color="#2D6A4F"
          onPress={() => router.push('/inventory')}
        />
        <StatTile
          label="Low Stock"
          value={lowStock}
          icon={<AlertTriangle size={20} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/inventory')}
        />
        <StatTile
          label="Out of Stock"
          value={outOfStock}
          icon={<XCircle size={20} color="#C0392B" />}
          color="#C0392B"
          onPress={() => router.push('/inventory')}
        />
      </View>

      <View style={styles.totalCard}>
        <View style={styles.totalLeft}>
          <Boxes size={24} color="#16A085" />
          <View>
            <Text style={styles.totalLabel}>Total Books in Stock</Text>
            <Text style={styles.totalValue}>{totalUnits} units</Text>
          </View>
        </View>
        <View style={styles.totalRight}>
          <TrendingDown size={16} color={needsAttention.length > 0 ? '#E67E22' : '#2D6A4F'} />
          <Text style={[styles.totalAlert, { color: needsAttention.length > 0 ? '#E67E22' : '#2D6A4F' }]}>
            {needsAttention.length} need attention
          </Text>
        </View>
      </View>

      <DashboardSection
        title="Needs Attention"
        action={{ label: 'Manage All', onPress: () => router.push('/inventory') }}
      >
        {needsAttention.slice(0, 4).map((item) => (
          <InventoryItemCard key={item.id} item={item} />
        ))}
        {needsAttention.length === 0 && (
          <Text style={styles.emptyText}>All stock levels are healthy</Text>
        )}
      </DashboardSection>

      <DashboardSection title="Quick Actions">
        <ActionCard
          title="Update Stock"
          subtitle="Adjust stock levels for any book"
          icon={<Edit3 size={24} color="#16A085" />}
          color="#16A085"
          onPress={() => router.push('/inventory')}
        />
        <ActionCard
          title="Full Inventory"
          subtitle="View all books and their stock status"
          icon={<Package size={24} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/inventory')}
          badge={`${inventory.length}`}
        />
        <ActionCard
          title="Club Book Library"
          subtitle="Manage borrowable books & approve requests"
          icon={<BookOpen size={24} color="#2980B9" />}
          color="#2980B9"
          onPress={() => router.push('/borrow-requests' as any)}
          badge={borrowRequests.filter(r => r.status === 'pending').length > 0 ? `${borrowRequests.filter(r => r.status === 'pending').length}` : undefined}
        />
        <ActionCard
          title="Manage Catalog"
          subtitle="Add, edit or remove book listings"
          icon={<BookMarked size={24} color="#6C3483" />}
          color="#6C3483"
          onPress={() => router.push('/manage-catalog' as any)}
        />
        <ActionCard
          title="Supplier Orders"
          subtitle="View orders placed to suppliers"
          icon={<Package size={24} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/supplier-orders')}
        />
        <ActionCard
          title="Print Reports"
          subtitle="Generate inventory status reports"
          icon={<FileText size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/reports')}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function InventoryItemCard({ item }: { item: InventoryRecord }) {
  const color = item.status === 'out-of-stock' ? '#C0392B' : '#E67E22';
  return (
    <TouchableOpacity
      style={styles.invCard}
      onPress={() => router.push('/inventory')}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.bookCover }} style={styles.invCover} contentFit="cover" />
      <View style={styles.invInfo}>
        <Text style={styles.invTitle} numberOfLines={1}>{item.bookTitle}</Text>
        <Text style={styles.invLocation}>{item.location}</Text>
        <View style={styles.invStockRow}>
          <Text style={[styles.invStock, { color }]}>{item.currentStock} units</Text>
          <Text style={styles.invMin}>Min: {item.minStock}</Text>
        </View>
      </View>
      <View style={[styles.invBadge, { backgroundColor: color + '18' }]}>
        {item.status === 'out-of-stock' ? (
          <XCircle size={14} color={color} />
        ) : (
          <AlertTriangle size={14} color={color} />
        )}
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
  totalCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 24,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  totalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  totalLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 2,
  },
  totalRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  totalAlert: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  invCard: {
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
  invCover: {
    width: 40,
    height: 56,
    borderRadius: 6,
  },
  invInfo: {
    flex: 1,
    marginLeft: 12,
  },
  invTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  invLocation: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  invStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  invStock: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  invMin: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  invBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

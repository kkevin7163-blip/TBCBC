import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Users,
  Megaphone,
  ClipboardList,
  Trash2,
  Shield,
  Package,
  Clock,
  Truck,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { Order, OrderStatus } from '@/types';
import { ROLE_CONFIGS } from '@/config/roles';
import { formatKES } from '@/utils/currency';

type AdminTab = 'users' | 'announcements' | 'orders';

const statusOptions: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

const statusIcons: Record<OrderStatus, React.ReactNode> = {
  pending: <Clock size={12} color="#E67E22" />,
  confirmed: <Package size={12} color="#3B82F6" />,
  shipped: <Truck size={12} color="#2D6A4F" />,
  delivered: <CheckCircle size={12} color="#1B4332" />,
};

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const { isAdmin, orders, updateOrderStatus, allUsers } = useAuth();
  const { announcements, removeAnnouncement } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  if (!isAdmin) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.notFound}>
          <Shield size={50} color={Colors.border} />
          <Text style={styles.notFoundText}>Admin access required</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const tabs: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
    { key: 'users', label: 'Users', icon: <Users size={16} color={activeTab === 'users' ? Colors.textLight : Colors.textSecondary} /> },
    { key: 'announcements', label: 'News', icon: <Megaphone size={16} color={activeTab === 'announcements' ? Colors.textLight : Colors.textSecondary} /> },
    { key: 'orders', label: 'Orders', icon: <ClipboardList size={16} color={activeTab === 'orders' ? Colors.textLight : Colors.textSecondary} /> },
  ];

  const handleDeleteAnnouncement = (id: string) => {
    Alert.alert('Delete', 'Delete this announcement?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeAnnouncement(id) },
    ]);
  };

  const handleUpdateOrder = (orderId: string, status: OrderStatus) => {
    updateOrderStatus(orderId, status);
    Alert.alert('Updated', `Order status updated to ${status}`);
  };

  const renderUsersTab = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Registered Members ({allUsers.length})</Text>
        <TouchableOpacity style={styles.addSmallButton} onPress={() => router.push('/user-management')}>
          <Text style={styles.addSmallButtonText}>Manage</Text>
        </TouchableOpacity>
      </View>
      {allUsers.map(u => (
        <View key={u.id} style={[styles.listItem, u.isSuspended && { opacity: 0.6 }]}>
          <View style={[styles.listAvatar, { backgroundColor: u.isSuspended ? '#9E9E9E' : (ROLE_CONFIGS[u.role]?.color ?? Colors.primary) }]}>
            <Text style={styles.listAvatarText}>{u.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.listInfo}>
            <Text style={styles.listName}>{u.name}</Text>
            <Text style={styles.listSub}>{u.email}</Text>
            {u.isSuspended && <Text style={styles.suspendedLabel}>⛔ Suspended</Text>}
          </View>
          <View style={[styles.rolePill, { backgroundColor: (ROLE_CONFIGS[u.role]?.color ?? Colors.primary) + '18' }]}>
            <Text style={[styles.rolePillText, { color: ROLE_CONFIGS[u.role]?.color ?? Colors.primary }]}>
              {ROLE_CONFIGS[u.role]?.label.split(' ')[0] ?? u.role}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const renderAnnouncementsTab = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Announcements ({announcements.length})</Text>
        <TouchableOpacity style={styles.addSmallButton} onPress={() => router.push('/create-announcement')}>
          <Text style={styles.addSmallButtonText}>+ New</Text>
        </TouchableOpacity>
      </View>
      {announcements.map(a => (
        <View key={a.id} style={styles.listItem}>
          <View style={styles.listInfo}>
            <Text style={styles.listName}>{a.title}</Text>
            <Text style={styles.listSub}>{a.category} — {a.date}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDeleteAnnouncement(a.id)} style={styles.deleteBtn}>
            <Trash2 size={16} color={Colors.error} />
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );

  const renderOrdersTab = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.tabContent}>
      <Text style={styles.sectionTitle}>All Orders ({orders.length})</Text>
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
    </ScrollView>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'users': return renderUsersTab();
      case 'announcements': return renderAnnouncementsTab();
      case 'orders': return renderOrdersTab();
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabBar}
      >
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            {tab.icon}
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {renderContent()}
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
  tabBar: { paddingHorizontal: 24, paddingVertical: 14, gap: 8 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { fontSize: 13, fontWeight: '500' as const, color: Colors.textSecondary },
  tabTextActive: { color: Colors.textLight },
  tabContent: { paddingHorizontal: 24, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: '600' as const, color: Colors.text, marginBottom: 14 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  addSmallButton: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.primary },
  addSmallButtonText: { fontSize: 13, fontWeight: '600' as const, color: Colors.textLight },
  listItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  listAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  listAvatarText: { fontSize: 16, fontWeight: '600' as const, color: Colors.textLight },
  listInfo: { flex: 1, marginLeft: 12 },
  listName: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  listSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  suspendedLabel: { fontSize: 11, color: '#C0392B', fontWeight: '600' as const, marginTop: 2 },
  rolePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  rolePillText: { fontSize: 11, fontWeight: '600' as const },
  deleteBtn: { padding: 8 },
  orderCard: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  Platform,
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
  Printer,
  X,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { OrderStatus } from '@/types';
import { ROLE_CONFIGS } from '@/config/roles';
import { formatKES, formatKESDecimal } from '@/utils/currency';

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
  const { announcements, removeAnnouncement, transactions, inventory } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [showPrintModal, setShowPrintModal] = useState(false);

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

  const handleUpdateOrder = (id: string, newStatus: OrderStatus) => {
    updateOrderStatus(id, newStatus);
    Alert.alert('Success', `Order #${id.slice(-6)} marked as ${newStatus}`);
  };

  const handlePrintReport = async (type: 'users' | 'orders' | 'announcements' | 'finance' | 'inventory') => {
    let reportContent = '';
    let title = '';

    if (type === 'users') {
      title = 'Users Report';
      const staffUsers = allUsers.filter(u => u.role !== 'customer');
      reportContent = `Total Users (Staff/System): ${staffUsers.length}\n\n`;
      staffUsers.forEach(u => {
        reportContent += `- ${u.name} (${u.email}) - Role: ${u.role}\n`;
      });
    } else if (type === 'orders') {
      title = 'Orders Report';
      reportContent = `Total Orders: ${orders.length}\n\n`;
      orders.forEach(o => {
        reportContent += `- Order #${o.id.slice(-6)} by ${o.userName}: ${formatKES(o.total)} - Status: ${o.status}\n`;
      });
    } else if (type === 'announcements') {
      title = 'Announcements Report';
      reportContent = `Total Announcements: ${announcements.length}\n\n`;
      announcements.forEach(a => {
        reportContent += `- [${a.category.toUpperCase()}] ${a.title} (${a.date})\n`;
      });
    } else if (type === 'finance') {
      title = 'Finance Report';
      const revenue = (transactions ?? []).filter(t => t.type === 'revenue' && t.status === 'completed').reduce((s, t) => s + t.amount, 0);
      const expenses = (transactions ?? []).filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const refunds = (transactions ?? []).filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
      const netProfit = revenue - expenses - refunds;
      const disputedOrders = orders.filter(o => o.disputed);
      
      reportContent = `Monthly Financials\n\nRevenue: ${formatKESDecimal(revenue)}\nExpenses: ${formatKESDecimal(expenses)}\nRefunds: ${formatKESDecimal(refunds)}\nNet Profit: ${formatKESDecimal(netProfit)}\n\nTotal Transaction Count: ${(transactions ?? []).length}\nDisputed Payments Count: ${disputedOrders.length}`;
    } else if (type === 'inventory') {
      title = 'Inventory Report';
      const lowCount = (inventory ?? []).filter(i => i.status === 'low-stock').length;
      const outCount = (inventory ?? []).filter(i => i.status === 'out-of-stock').length;
      const inCount = (inventory ?? []).filter(i => i.status === 'in-stock').length;
      const totalUnits = (inventory ?? []).reduce((s, i) => s + i.currentStock, 0);
      
      reportContent = `Inventory Summary\n\nTotal Books: ${(inventory ?? []).length}\nTotal Units: ${totalUnits}\nIn-Stock: ${inCount}\nLow-Stock: ${lowCount}\nOut-of-Stock: ${outCount}`;
    }

    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: #3B82F6; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
      </style></head><body>
      <h1>${title}</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${reportContent}</pre>
      <div class="footer">Text Book Centre &mdash; Admin</div>
      </body></html>
    `;

    try {
      setShowPrintModal(false);
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('✅ Generated', 'Report was generated and sent to the print dialog.');
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title, UTI: 'com.adobe.pdf' });
        } else {
          Alert.alert('✅ Saved', `Report saved to: ${uri}`);
        }
      }
    } catch (_e: any) {
      Alert.alert('Error', 'Could not generate report.');
    }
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
        <TouchableOpacity onPress={() => setShowPrintModal(true)} style={styles.printHeaderBtn}>
          <Printer size={20} color={Colors.primary} />
        </TouchableOpacity>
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
      >
        {renderContent()}
      </ScrollView>

      {/* Print Options Modal */}
      <Modal visible={showPrintModal} transparent animationType="fade" onRequestClose={() => setShowPrintModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Print Reports</Text>
              <TouchableOpacity onPress={() => setShowPrintModal(false)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Select a report to generate and print.</Text>
            
            <TouchableOpacity style={styles.printOptionBtn} onPress={() => handlePrintReport('users')}>
              <Users size={18} color={Colors.primary} />
              <Text style={styles.printOptionText}>Users Report</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.printOptionBtn} onPress={() => handlePrintReport('orders')}>
              <Package size={18} color={Colors.primary} />
              <Text style={styles.printOptionText}>Orders Report</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.printOptionBtn} onPress={() => handlePrintReport('announcements')}>
              <Megaphone size={18} color={Colors.primary} />
              <Text style={styles.printOptionText}>Announcements Report</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.printOptionBtn} onPress={() => handlePrintReport('finance')}>
              <Shield size={18} color={Colors.primary} />
              <Text style={styles.printOptionText}>Finance Report</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.printOptionBtn} onPress={() => handlePrintReport('inventory')}>
              <ClipboardList size={18} color={Colors.primary} />
              <Text style={styles.printOptionText}>Inventory Report</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  statusChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600' as const,
  },
  printHeaderBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 20,
  },
  printOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  printOptionText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
  scrollContent: { flexGrow: 1 },
});

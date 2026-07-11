import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, FileText, Users, BookOpen, DollarSign,
  Package, Truck, Calendar, Download,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { defaultUsers } from '@/mocks/users';
import { books } from '@/mocks/books';
import { hasPermission } from '@/config/roles';
import { formatKES } from '@/utils/currency';

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { user, orders } = useAuth();
  const { events, shipments, transactions, inventory, supplierOrders, swapListings, announcements } = useApp();

  const revenue = transactions.filter(t => t.type === 'revenue').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const refunds = transactions.filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
  const netProfit = revenue - expenses - refunds;

  const reports = [
    {
      title: 'User Summary Report',
      icon: <Users size={22} color="#1B4332" />,
      color: '#1B4332',
      summary: `${defaultUsers.length} users\n${defaultUsers.filter(u => u.role === 'customer').length} members, ${defaultUsers.filter(u => u.role !== 'customer').length} staff`,
      canView: hasPermission(user?.role, 'view-users'),
    },
    {
      title: 'Book Catalog Report',
      icon: <BookOpen size={22} color="#D4A843" />,
      color: '#D4A843',
      summary: `${books.length} books\n${books.filter(b => b.isFeatured).length} featured, ${books.filter(b => b.isBookOfMonth).length} book of month`,
      canView: hasPermission(user?.role, 'view-books'),
    },
    {
      title: 'Financial Summary Report',
      icon: <DollarSign size={22} color="#8E44AD" />,
      color: '#8E44AD',
      summary: `Revenue: ${formatKES(revenue)}\nExpenses: ${formatKES(expenses)}\nNet: ${formatKES(netProfit)}`,
      canView: hasPermission(user?.role, 'view-finance'),
    },
    {
      title: 'Inventory Status Report',
      icon: <Package size={22} color="#16A085" />,
      color: '#16A085',
      summary: `${inventory.length} items\n${inventory.filter(i => i.status === 'low-stock').length} low stock, ${inventory.filter(i => i.status === 'out-of-stock').length} out of stock`,
      canView: hasPermission(user?.role, 'view-inventory'),
    },
    {
      title: 'Shipment Tracking Report',
      icon: <Truck size={22} color="#E67E22" />,
      color: '#E67E22',
      summary: `${shipments.length} shipments\n${shipments.filter(s => s.status === 'delivered').length} delivered, ${shipments.filter(s => s.status !== 'delivered').length} active`,
      canView: hasPermission(user?.role, 'view-shipments'),
    },
    {
      title: 'Events & Venues Report',
      icon: <Calendar size={22} color="#2980B9" />,
      color: '#2980B9',
      summary: `${events.length} events\n${events.filter(e => e.status === 'upcoming').length} upcoming, ${events.filter(e => e.status === 'completed').length} completed`,
      canView: hasPermission(user?.role, 'view-events'),
    },
    {
      title: 'Orders Report',
      icon: <FileText size={22} color="#C0392B" />,
      color: '#C0392B',
      summary: `${orders.length} orders\n${orders.filter(o => o.paymentStatus === 'unpaid').length} unpaid`,
      canView: hasPermission(user?.role, 'view-orders'),
    },
    {
      title: 'Supplier Orders Report',
      icon: <Truck size={22} color="#E67E22" />,
      color: '#E67E22',
      summary: `${supplierOrders.length} supplier orders\nTotal value: ${formatKES(supplierOrders.reduce((s, o) => s + o.totalCost, 0))}`,
      canView: hasPermission(user?.role, 'view-supplier-orders'),
    },
  ];

  const handlePrint = async (report: typeof reports[0]) => {
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: ${report.color}; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
      </style></head><body>
      <h1>${report.title}</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${report.summary}</pre>
      <div class="footer">TBC Bookclub &mdash; Internal Report</div>
      </body></html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('✅ Downloaded', `${report.title} has been downloaded.`);
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: report.title, UTI: 'com.adobe.pdf' });
        Alert.alert('✅ Downloaded', `${report.title} has been saved to your device.`);
      } else {
        Alert.alert('✅ Saved', `Report saved to: ${uri}`);
      }
    } catch {
      Alert.alert('Error', 'Could not generate report. Please try again.');
    }
  };

  const availableReports = reports.filter(r => r.canView);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reports</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.introCard}>
        <FileText size={28} color={Colors.primary} />
        <View style={styles.introInfo}>
          <Text style={styles.introTitle}>Generate & Download Reports</Text>
          <Text style={styles.introSub}>Tap any report to download it as a PDF</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {availableReports.map((report, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.reportCard}
            onPress={() => handlePrint(report)}
            activeOpacity={0.7}
          >
            <View style={[styles.reportIcon, { backgroundColor: report.color + '18' }]}>
              {report.icon}
            </View>
            <View style={styles.reportInfo}>
              <Text style={styles.reportTitle}>{report.title}</Text>
              <Text style={styles.reportSummary}>{report.summary}</Text>
            </View>
            <View style={styles.reportActions}>
              <TouchableOpacity style={styles.printIconBtn} onPress={() => handlePrint(report)}>
                <Download size={18} color={report.color} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}
        {availableReports.length === 0 && (
          <Text style={styles.emptyText}>No reports available for your role</Text>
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
  introCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    margin: 24, backgroundColor: Colors.surface, borderRadius: 16,
    padding: 18, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  introInfo: { flex: 1 },
  introTitle: { fontSize: 16, fontWeight: '700' as const, color: Colors.text },
  introSub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  reportCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  reportIcon: {
    width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
  },
  reportInfo: { flex: 1, marginLeft: 14 },
  reportTitle: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  reportSummary: { fontSize: 12, color: Colors.textMuted, marginTop: 4, lineHeight: 16 },
  reportActions: { flexDirection: 'row' },
  printIconBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
});

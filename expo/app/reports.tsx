import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform, Modal,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, FileText, Users, BookOpen, DollarSign,
  Package, Truck, Calendar, Download, Eye, X,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';

import { books } from '@/mocks/books';
import { hasPermission } from '@/config/roles';
import { formatKES } from '@/utils/currency';

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { user, orders, allUsers } = useAuth();
  const { events, shipments, transactions, inventory, supplierOrders } = useApp();

  // Preview modal state
  const [previewReport, setPreviewReport] = useState<{
    title: string; color: string; icon: React.ReactNode; content: string;
  } | null>(null);
  const [downloading, setDownloading] = useState(false);

  const revenue = transactions.filter(t => t.type === 'revenue').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const refunds = transactions.filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
  const netProfit = revenue - expenses - refunds;

  const reports = [
    {
      title: 'User Summary Report',
      icon: <Users size={22} color="#1B4332" />,
      color: '#1B4332',
      summary: user?.role === 'admin'
        ? `${allUsers.filter(u => u.role !== 'customer').length} staff/system users`
        : `${allUsers.length} users\n${allUsers.filter(u => u.role === 'customer').length} members, ${allUsers.filter(u => u.role !== 'customer').length} staff`,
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

  /** Build full detailed text for a given report */
  const buildContent = (report: typeof reports[0]): string => {
    let detailedContent = report.summary;
    if (report.title === 'Book Catalog Report') {
      const bookDetails = books.map(b =>
        `• ${b.title} by ${b.author}\n  Price: ${formatKES(b.price)} | Stock: ${b.stock} | ${b.isFeatured ? '⭐ Featured' : ''} ${b.isBookOfMonth ? '🏆 Book of Month' : ''}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nBOOK DETAILS:\n\n${bookDetails}`;
    } else if (report.title === 'Supplier Orders Report') {
      const orderDetails = supplierOrders.map(o =>
        `• Order #${o.id.slice(-6)}\n  Supplier: ${o.supplierName}\n  Book: ${o.bookTitle}\n  Quantity: ${o.quantity}\n  Total: ${formatKES(o.totalCost)}\n  Status: ${o.status}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nSUPPLIER ORDER DETAILS:\n\n${orderDetails}`;
    } else if (report.title === 'Inventory Status Report') {
      const inventoryDetails = inventory.map(i =>
        `• ${i.bookTitle}\n  Current Stock: ${i.currentStock}\n  Min Stock: ${i.minStock}\n  Status: ${i.status}\n  Location: ${i.location || 'N/A'}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nINVENTORY DETAILS:\n\n${inventoryDetails}`;
    } else if (report.title === 'User Summary Report') {
      const listToUse = user?.role === 'admin'
        ? allUsers.filter(u => u.role !== 'customer')
        : allUsers;
      const userDetails = listToUse.map(u =>
        `• ${u.name} (${u.email})\n  Role: ${u.role}\n  Status: ${u.isSuspended ? '⛔ Suspended' : '✅ Active'}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nUSER DETAILS:\n\n${userDetails}`;
    } else if (report.title === 'Orders Report') {
      const orderDetails = orders.map(o =>
        `• Order #${o.id.slice(-6)}\n  Customer: ${o.userName}\n  Total: ${formatKES(o.total)}\n  Items: ${o.items.length}\n  Status: ${o.status}\n  Payment: ${o.paymentStatus}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nORDER DETAILS:\n\n${orderDetails}`;
    } else if (report.title === 'Shipment Tracking Report') {
      const shipmentDetails = shipments.map(s =>
        `• Shipment #${s.id.slice(-6)}\n  Destination: ${s.destination}\n  Status: ${s.status}\n  ETA: ${s.estimatedDelivery || 'N/A'}\n  Carrier: ${s.carrier}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nSHIPMENT DETAILS:\n\n${shipmentDetails}`;
    } else if (report.title === 'Events & Venues Report') {
      const eventDetails = events.map(e =>
        `• ${e.title}\n  Date: ${e.date}\n  Venue: ${e.venue}\n  Address: ${e.address}\n  Status: ${e.status}\n  Registered: ${e.registeredCount}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nEVENT DETAILS:\n\n${eventDetails}`;
    } else if (report.title === 'Financial Summary Report') {
      const transactionDetails = transactions.map(t =>
        `• ${t.type.toUpperCase()}: ${formatKES(t.amount)}\n  Description: ${t.description}\n  Date: ${t.date}`
      ).join('\n\n');
      detailedContent = `${report.summary}\n\nTRANSACTION DETAILS:\n\n${transactionDetails}`;
    }
    return detailedContent;
  };

  /** Open the preview modal */
  const handlePreview = (report: typeof reports[0]) => {
    const content = buildContent(report);
    setPreviewReport({ title: report.title, color: report.color, icon: report.icon, content });
  };

  /** Build HTML and generate/share the PDF */
  const handlePrint = async (report: typeof reports[0], content: string) => {
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        @media print {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: ${report.color}; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
          @page { margin: 20mm; }
        }
        @media screen {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: ${report.color}; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
        }
      </style></head><body>
      <h1>${report.title}</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${content}</pre>
      <div class="footer">Text Book Centre &mdash; Internal Report</div>
      </body></html>
    `;
    try {
      setDownloading(true);
      if (Platform.OS === 'web') {
        try {
          await Print.printAsync({ html });
          Alert.alert('✅ Generated', `${report.title} was generated and sent to the print dialog.`);
        } catch (_e) {
          Alert.alert('Error', 'Could not generate report. Please try again.');
        }
      } else {
        let uri: string | undefined;
        try {
          uri = (await Print.printToFileAsync({ html })).uri;
        } catch (_firstErr) {
          try {
            uri = (await Print.printToFileAsync({ html })).uri;
          } catch (secondErr) {
            console.log('printToFileAsync failed twice for report:', secondErr);
            throw secondErr;
          }
        }
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri!, { mimeType: 'application/pdf', dialogTitle: report.title, UTI: 'com.adobe.pdf' });
        } else {
          Alert.alert('✅ Saved', `Report saved to: ${uri}`);
        }
      }
    } catch (e: any) {
      const msg = e?.message ? ` (${e.message})` : '';
      Alert.alert('Error', `Could not generate report. Please try again.${msg}`);
    } finally {
      setDownloading(false);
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
          <Text style={styles.introTitle}>Generate &amp; Download Reports</Text>
          <Text style={styles.introSub}>Tap 👁 to preview • Tap ⬇ to download PDF</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {availableReports.map((report, idx) => (
          <View key={idx} style={styles.reportCard}>
            <View style={[styles.reportIcon, { backgroundColor: report.color + '18' }]}>
              {report.icon}
            </View>
            <View style={styles.reportInfo}>
              <Text style={styles.reportTitle}>{report.title}</Text>
              <Text style={styles.reportSummary}>{report.summary}</Text>
            </View>
            <View style={styles.reportActions}>
              {/* Preview */}
              <TouchableOpacity
                style={[styles.actionIconBtn, { backgroundColor: report.color + '18', marginRight: 6 }]}
                onPress={() => handlePreview(report)}
              >
                <Eye size={16} color={report.color} />
              </TouchableOpacity>
              {/* Direct download */}
              <TouchableOpacity
                style={styles.actionIconBtn}
                onPress={() => handlePrint(report, buildContent(report))}
              >
                <Download size={16} color={report.color} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {availableReports.length === 0 && (
          <Text style={styles.emptyText}>No reports available for your role</Text>
        )}
      </ScrollView>

      {/* ── Preview Modal ── */}
      <Modal
        visible={!!previewReport}
        transparent
        animationType="slide"
        onRequestClose={() => setPreviewReport(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={styles.previewCard}>
            {/* Header */}
            <View style={styles.previewHeader}>
              <View style={styles.previewHeaderLeft}>
                {previewReport && (
                  <View style={[styles.previewIconBox, { backgroundColor: previewReport.color + '18' }]}>
                    {previewReport.icon}
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewTitle} numberOfLines={2}>{previewReport?.title}</Text>
                  <Text style={styles.previewDate}>Preview · {new Date().toLocaleDateString('en-KE')}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setPreviewReport(null)} style={styles.previewCloseBtn}>
                <X size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.previewDivider} />

            {/* Scrollable content */}
            <ScrollView style={styles.previewScrollView} showsVerticalScrollIndicator={true}>
              <Text style={styles.previewContent}>{previewReport?.content}</Text>
            </ScrollView>

            {/* Footer */}
            <View style={styles.previewFooter}>
              <TouchableOpacity
                style={styles.previewCancelBtn}
                onPress={() => setPreviewReport(null)}
              >
                <Text style={styles.previewCancelText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.previewDownloadBtn,
                  { backgroundColor: previewReport?.color ?? Colors.primary },
                  downloading && { opacity: 0.7 },
                ]}
                disabled={downloading}
                onPress={async () => {
                  if (!previewReport) return;
                  const report = availableReports.find(r => r.title === previewReport.title);
                  if (report) {
                    const content = previewReport.content;
                    setPreviewReport(null);
                    await handlePrint(report, content);
                  }
                }}
              >
                <Download size={16} color="#FFFFFF" />
                <Text style={styles.previewDownloadText}>
                  {downloading ? 'Preparing PDF…' : 'Download PDF'}
                </Text>
              </TouchableOpacity>
            </View>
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
  reportActions: { flexDirection: 'row', alignItems: 'center' },
  actionIconBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
  // Preview Modal
  previewOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end',
  },
  previewCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 20, paddingHorizontal: 20, paddingBottom: 12,
    maxHeight: '88%', minHeight: '60%',
  },
  previewHeader: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between', marginBottom: 14,
  },
  previewHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 8 },
  previewIconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontSize: 16, fontWeight: '700' as const, color: Colors.text, lineHeight: 21 },
  previewDate: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  previewCloseBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center',
  },
  previewDivider: { height: 1, backgroundColor: Colors.cardBorder, marginBottom: 14 },
  previewScrollView: { flex: 1, marginBottom: 12 },
  previewContent: {
    fontSize: 13, color: Colors.text, lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  previewFooter: {
    flexDirection: 'row', gap: 10,
    paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.cardBorder,
  },
  previewCancelBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center',
    backgroundColor: Colors.surfaceAlt, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  previewCancelText: { fontSize: 14, fontWeight: '600' as const, color: Colors.textSecondary },
  previewDownloadBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 12,
  },
  previewDownloadText: { fontSize: 14, fontWeight: '700' as const, color: '#FFFFFF' },
});

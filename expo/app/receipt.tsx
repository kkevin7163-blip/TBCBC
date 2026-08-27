import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Printer, CheckCircle, Share2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { Order } from '@/types';
import { formatKES } from '@/utils/currency';
import { buildReceiptHtml } from '@/utils/receipt';

export default function ReceiptScreen() {
  const insets = useSafeAreaInsets();
  const { orders, user } = useAuth();
  const params = useLocalSearchParams<{ orderId?: string }>();
  const [isPrinting, setIsPrinting] = useState<boolean>(false);

  const order: Order | undefined = orders.find(
    (o) => o.id === params.orderId
  );

  const handlePrint = useCallback(async () => {
    if (!order) return;
    setIsPrinting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const html = buildReceiptHtml(order, user);
      let uri: string | undefined;
      try {
        uri = (await Print.printToFileAsync({ html })).uri;
      } catch (_firstErr) {
        try {
          uri = (await Print.printToFileAsync({ html })).uri;
        } catch (secondErr) {
          console.log('printToFileAsync failed twice for receipt:', secondErr);
          throw secondErr;
        }
      }
      // Treat file generation success as primary success
      if (Platform.OS === 'web') {
        try {
          if (typeof window !== 'undefined') {
            const w = window.open('', '_blank');
            if (!w) throw new Error('Unable to open print window');
            w.document.open();
            w.document.write(html);
            w.document.close();
            setTimeout(() => {
              try { w.focus(); w.print(); w.close(); } catch (_) { /* ignore */ }
            }, 250);
            Alert.alert('✅ Generated', 'Your receipt was generated and sent to the print dialog.');
          } else {
            await Print.printAsync({ html });
            Alert.alert('✅ Receipt Downloaded', 'Your receipt has been downloaded successfully to your device.');
          }
        } catch (_e) {
          Alert.alert('✅ Generated', 'Your receipt was generated successfully. If it did not download automatically, please try again.');
        }
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Text Book Centre Receipt',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('✅ Receipt Saved', `Your receipt has been saved to: ${uri}`);
      }
    } catch (e: any) {
      const msg = e?.message ? ` (${e.message})` : '';
      Alert.alert('Download Failed', `Could not download receipt. Please try again.${msg}`);
    } finally {
      setIsPrinting(false);
    }
  }, [order, user]);

  const handleShare = useCallback(async () => {
    if (!order) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const html = buildReceiptHtml(order, user);
      let uri: string | undefined;
      try {
        uri = (await Print.printToFileAsync({ html })).uri;
      } catch (_firstErr) {
        try {
          uri = (await Print.printToFileAsync({ html })).uri;
        } catch (secondErr) {
          console.log('printToFileAsync failed twice for receipt share:', secondErr);
          throw secondErr;
        }
      }
      if (await Sharing.isAvailableAsync()) {
        try {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Text Book Centre Receipt',
            UTI: 'com.adobe.pdf',
          });
        } catch (_e) {
          Alert.alert('Could not share', 'The receipt was generated but could not be shared.');
        }
      } else {
        Alert.alert('Generated', `Receipt saved to: ${uri}`);
      }
    } catch (_e) {
      Alert.alert('Could not share', 'Please try again.');
    }
  }, [order, user]);

  if (!order) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Receipt</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Receipt not found</Text>
        </View>
      </View>
    );
  }

  if (order.paymentStatus !== 'paid') {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Receipt</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { fontWeight: '700', color: '#C0392B', marginBottom: 8 }]}>Receipt Unavailable</Text>
          <Text style={{ fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: 40 }}>
            Your receipt will be available here once the finance manager confirms your payment.
          </Text>
        </View>
      </View>
    );
  }

  const dateStr = new Date(order.createdAt).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Receipt</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
      >
        <View style={styles.successBanner}>
          <View style={styles.successIconWrap}>
            <CheckCircle size={36} color={Colors.textLight} />
          </View>
          <Text style={styles.successTitle}>Payment Successful</Text>
          <Text style={styles.successSub}>Your books are on the way. Happy reading!</Text>
        </View>

        <View style={styles.receiptCard}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.brandName}>TEXT BOOK CENTRE</Text>
              <Text style={styles.brandTagline}>Read. Share. Belong.</Text>
            </View>
            <View style={[styles.paidBadge, order.paymentStatus === 'paid' ? styles.paidGreen : styles.paidAmber]}>
              <Text style={styles.paidBadgeText}>
                {order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Receipt No.</Text>
              <Text style={styles.metaValue}>#{order.id.slice(-8).toUpperCase()}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Date</Text>
              <Text style={styles.metaValue}>{dateStr}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Customer</Text>
              <Text style={styles.metaValue} numberOfLines={1}>{user?.name ?? order.userName}</Text>
            </View>
          </View>

          <View style={styles.tableHeader}>
            <Text style={[styles.colBook, styles.colHead]}>Book</Text>
            <Text style={[styles.colQty, styles.colHead]}>Qty</Text>
            <Text style={[styles.colPrice, styles.colHead, styles.alignRight]}>Price</Text>
          </View>

          {order.items.map((item, idx) => (
            <View key={idx} style={styles.tableRow}>
              <View style={styles.colBook}>
                <Image
                  source={{ uri: item.bookCover }}
                  style={styles.rowCover}
                  contentFit="cover"
                />
                <Text style={styles.rowTitle} numberOfLines={2}>{item.bookTitle}</Text>
              </View>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={[styles.colPrice, styles.alignRight]}>
                {formatKES(item.price * item.quantity)}
              </Text>
            </View>
          ))}

          <View style={styles.totalsWrap}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Items</Text>
              <Text style={styles.totalSubValue}>{itemCount}</Text>
            </View>
            <View style={styles.grandRow}>
              <Text style={styles.grandLabel}>Total Paid</Text>
              <Text style={styles.grandValue}>{formatKES(order.total)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.note}>
          Thank you for shopping at Text Book Centre. Keep this receipt for your records.
        </Text>
      </ScrollView>

      <View style={[styles.actionBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShare}
          disabled={isPrinting}
        >
          <Share2 size={20} color={Colors.primary} />
          <Text style={styles.shareText}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.printButton, isPrinting && styles.printButtonDisabled]}
          onPress={handlePrint}
          disabled={isPrinting}
        >
          {isPrinting ? (
            <ActivityIndicator color={Colors.textLight} size="small" />
          ) : (
            <Printer size={20} color={Colors.textLight} />
          )}
          <Text style={styles.printText}>
            {isPrinting ? 'Preparing…' : 'Print / Save PDF'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  successBanner: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 18,
  },
  successIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  successSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  receiptCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 20,
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.primary,
    letterSpacing: 1,
  },
  brandTagline: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  paidBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  paidGreen: {
    backgroundColor: '#E8F5E9',
  },
  paidAmber: {
    backgroundColor: '#FFF8E7',
  },
  paidBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  metaItem: {
    flex: 1,
    minWidth: 90,
  },
  metaLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: Colors.textMuted,
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  colHead: {
    fontSize: 10,
    fontWeight: '700' as const,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: Colors.primary,
  },
  colBook: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  colQty: {
    width: 40,
    fontSize: 13,
    color: Colors.text,
    textAlign: 'center',
  },
  colPrice: {
    width: 110,
    fontSize: 13,
    color: Colors.text,
  },
  alignRight: {
    textAlign: 'right',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  rowCover: {
    width: 30,
    height: 42,
    borderRadius: 4,
    marginRight: 10,
  },
  rowTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.text,
  },
  totalsWrap: {
    marginTop: 14,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  totalLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  totalSubValue: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 2,
    borderTopColor: Colors.primary,
    marginTop: 10,
    paddingTop: 12,
  },
  grandLabel: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  grandValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  note: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  shareButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  shareText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  printButton: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  printButtonDisabled: {
    opacity: 0.7,
  },
  printText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
});

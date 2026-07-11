import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal,
  TextInput, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Package, AlertTriangle, CheckCircle, XCircle,
  Edit3, X, FileText, Download,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { InventoryRecord } from '@/types';
import { hasPermission } from '@/config/roles';

const statusConfig: Record<InventoryRecord['status'], { color: string; icon: React.ReactNode }> = {
  'in-stock': { color: '#2D6A4F', icon: <CheckCircle size={14} color="#2D6A4F" /> },
  'low-stock': { color: '#E67E22', icon: <AlertTriangle size={14} color="#E67E22" /> },
  'out-of-stock': { color: '#C0392B', icon: <XCircle size={14} color="#C0392B" /> },
};

export default function InventoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { inventory, updateInventoryStock, catalog, addSupplierOrder } = useApp();
  const [editingItem, setEditingItem] = useState<InventoryRecord | null>(null);
  const [newStock, setNewStock] = useState('');
  const [filter, setFilter] = useState<'all' | 'low-stock' | 'out-of-stock'>('all');
  const canManage = hasPermission(user?.role, 'manage-inventory');

  const filtered = filter === 'all' ? inventory : inventory.filter(i => i.status === filter);

  const handleSaveStock = () => {
    if (!editingItem) return;
    const stock = parseInt(newStock);
    if (isNaN(stock) || stock < 0) {
      Alert.alert('Invalid', 'Please enter a valid number');
      return;
    }
    updateInventoryStock(editingItem.bookId, stock, user?.id ?? '', user?.name ?? 'Staff');
    setEditingItem(null);
    setNewStock('');
    Alert.alert('Updated', `Stock updated to ${stock} units`);
  };

  const handlePrint = async () => {
    const lowCount = inventory.filter(i => i.status === 'low-stock').length;
    const outCount = inventory.filter(i => i.status === 'out-of-stock').length;
    const total = inventory.reduce((s, i) => s + i.currentStock, 0);
    const summaryText = `Total Books: ${inventory.length}\nTotal Units: ${total}\nIn Stock: ${inventory.length - lowCount - outCount}\nLow Stock: ${lowCount}\nOut of Stock: ${outCount}`;
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
        h1 { font-size: 22px; color: #16A085; margin-bottom: 8px; }
        .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
        pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
        .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
      </style></head><body>
      <h1>Inventory Status Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${summaryText}</pre>
      <div class="footer">TBC Bookclub &mdash; Inventory Management</div>
      </body></html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
        Alert.alert('✅ Downloaded', 'Inventory report has been downloaded.');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Inventory Report', UTI: 'com.adobe.pdf' });
        Alert.alert('✅ Downloaded', 'Inventory report has been saved to your device.');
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
        <Text style={styles.headerTitle}>Inventory</Text>
        <TouchableOpacity onPress={handlePrint} style={styles.printBtn}>
          <Download size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {(['all', 'low-stock', 'out-of-stock'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'All Items' : f === 'low-stock' ? 'Low Stock' : 'Out of Stock'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filtered.map(item => {
          const config = statusConfig[item.status];
          return (
            <View key={item.id} style={styles.invCard}>
              <Image source={{ uri: item.bookCover }} style={styles.invCover} contentFit="cover" />
              <View style={styles.invInfo}>
                <Text style={styles.invTitle} numberOfLines={1}>{item.bookTitle}</Text>
                <Text style={styles.invLocation}>{item.location}</Text>
                <View style={styles.invStockRow}>
                  <Text style={[styles.invStock, { color: config.color }]}>
                    {item.currentStock} units
                  </Text>
                  <Text style={styles.invMin}>Min: {item.minStock}</Text>
                </View>
                <Text style={styles.invUpdated}>
                  Updated by {item.updatedByName} on {new Date(item.lastUpdated).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.invRight}>
                <View style={[styles.invBadge, { backgroundColor: config.color + '18' }]}>
                  {config.icon}
                  <Text style={[styles.invBadgeText, { color: config.color }]}>
                    {item.status.replace('-', ' ')}
                  </Text>
                </View>
                {canManage && (
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => {
                      setEditingItem(item);
                      setNewStock(String(item.currentStock));
                    }}
                  >
                    <Edit3 size={15} color={Colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
        {filtered.length === 0 && (
          <Text style={styles.emptyText}>No items in this category</Text>
        )}
      </ScrollView>

      <Modal visible={!!editingItem} transparent animationType="fade" onRequestClose={() => setEditingItem(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Stock</Text>
              <TouchableOpacity onPress={() => setEditingItem(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            {editingItem && (
              <>
                <Text style={styles.modalBookTitle}>{editingItem.bookTitle}</Text>
                <Text style={styles.modalCurrent}>Current: {editingItem.currentStock} units (Min: {editingItem.minStock})</Text>
                <Text style={styles.inputLabel}>New Stock Quantity</Text>
                <TextInput
                  style={styles.input}
                  value={newStock}
                  onChangeText={setNewStock}
                  keyboardType="numeric"
                  placeholder="Enter new stock count"
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveStock}>
                  <Text style={styles.saveBtnText}>Update Stock</Text>
                </TouchableOpacity>

                {(editingItem.status === 'low-stock' || editingItem.status === 'out-of-stock') && (
                  <TouchableOpacity
                    style={[styles.saveBtn, { backgroundColor: '#E67E22', marginTop: 10 }]}
                    onPress={() => {
                      const bookDetail = catalog.find(b => b.id === editingItem.bookId);
                      const cost = bookDetail?.cost ?? 500;
                      const qty = 50;
                      
                      const order = {
                        id: `sup-ord-${Date.now()}`,
                        supplierId: bookDetail?.supplierId || 'supplier-1',
                        supplierName: 'Nairobi Book Distributors Ltd',
                        bookId: editingItem.bookId,
                        bookTitle: editingItem.bookTitle,
                        bookCover: editingItem.bookCover,
                        quantity: qty,
                        unitCost: cost,
                        totalCost: cost * qty,
                        status: 'requested' as const,
                        createdAt: new Date().toLocaleDateString(),
                        expectedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString(),
                      };
                      addSupplierOrder(order);
                      setEditingItem(null);
                      Alert.alert('Reordered', `Placed a supplier order for ${qty} units of "${editingItem.bookTitle}".`);
                    }}
                  >
                    <Text style={styles.saveBtnText}>Order 50 Units from Supplier</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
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
  printBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 12, gap: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 13, fontWeight: '500' as const, color: Colors.textSecondary },
  filterTextActive: { color: Colors.textLight },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  invCard: {
    flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 14,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  invCover: { width: 45, height: 62, borderRadius: 6 },
  invInfo: { flex: 1, marginLeft: 12 },
  invTitle: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  invLocation: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  invStockRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  invStock: { fontSize: 14, fontWeight: '700' as const },
  invMin: { fontSize: 11, color: Colors.textMuted },
  invUpdated: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },
  invRight: { alignItems: 'flex-end', gap: 8, justifyContent: 'space-between' },
  invBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  invBadgeText: { fontSize: 10, fontWeight: '600' as const },
  editBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary + '15',
    alignItems: 'center', justifyContent: 'center',
  },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', paddingTop: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24, width: '100%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  modalBookTitle: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  modalCurrent: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  inputLabel: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 20, marginBottom: 8 },
  input: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 14, fontSize: 16, color: Colors.text,
    borderWidth: 1, borderColor: Colors.cardBorder,
  },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: Colors.textLight, fontSize: 16, fontWeight: '600' as const },
});

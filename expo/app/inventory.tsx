import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal,
  TextInput, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Download, Edit3, Package, ArrowLeft, AlertTriangle, ShoppingCart, X, ChevronDown, BookPlus, CheckCircle, XCircle } from 'lucide-react-native';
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
  const { user, orders, allUsers } = useAuth();
  const { inventory, updateInventoryStock, catalog, addSupplierOrder, releaseOrderInventory } = useApp();
  const [editingItem, setEditingItem] = useState<InventoryRecord | null>(null);
  const [newStock, setNewStock] = useState('');
  const [filter, setFilter] = useState<'all' | 'low-stock' | 'out-of-stock' | 'order-releases'>('all');
  const canManage = hasPermission(user?.role, 'manage-inventory');

  // Place Order modal state
  const [placingOrderFor, setPlacingOrderFor] = useState<InventoryRecord | null>(null);
  const [orderQty, setOrderQty] = useState('50');
  const [orderPrice, setOrderPrice] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [selectedSupplierName, setSelectedSupplierName] = useState('');
  const [showSupplierPicker, setShowSupplierPicker] = useState(false);
  
  // Custom book states
  const [isCustomBook, setIsCustomBook] = useState(false);
  const [customBookTitle, setCustomBookTitle] = useState('');

  const suppliers = (allUsers ?? []).filter(u => u.role === 'supplier' && !u.isSuspended && u.isApproved);

  const filtered = filter === 'order-releases' ? [] : filter === 'all' ? inventory : inventory.filter(i => i.status === filter);
  const unreleasedOrders = orders.filter(o => o.paymentStatus === 'paid' && o.status === 'pending');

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

  const openPlaceOrder = (item: InventoryRecord | null = null) => {
    if (item) {
      const bookDetail = catalog.find(b => b.id === item.bookId);
      setPlacingOrderFor(item);
      setIsCustomBook(false);
      setOrderQty('50');
      setOrderPrice(String(bookDetail?.cost ?? ''));
    } else {
      setIsCustomBook(true);
      setPlacingOrderFor(null);
      setCustomBookTitle('');
      setOrderQty('');
      setOrderPrice('');
    }
    
    if (suppliers.length > 0) {
      setSelectedSupplierId(suppliers[0].id);
      setSelectedSupplierName(suppliers[0].name);
    } else {
      setSelectedSupplierId('');
      setSelectedSupplierName('');
    }
  };

  const handlePlaceOrder = () => {
    if (!isCustomBook && !placingOrderFor) return;
    
    if (isCustomBook && !customBookTitle.trim()) {
      Alert.alert('Invalid', 'Please enter a book title for this custom request.');
      return;
    }
    
    const qty = parseInt(orderQty);
    const price = parseFloat(orderPrice);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert('Invalid', 'Please enter a valid quantity');
      return;
    }
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid', 'Please enter a valid unit price');
      return;
    }
    if (!selectedSupplierId) {
      Alert.alert('Invalid', 'Please select a supplier');
      return;
    }
    
    const finalBookTitle = isCustomBook ? customBookTitle.trim() : placingOrderFor!.bookTitle;
    
    const order = {
      id: `sup-ord-${Date.now()}`,
      supplierId: selectedSupplierId,
      supplierName: selectedSupplierName,
      bookId: isCustomBook ? `custom-${Date.now()}` : placingOrderFor!.bookId,
      bookTitle: finalBookTitle,
      bookCover: isCustomBook 
        ? 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=400&auto=format&fit=crop' 
        : placingOrderFor!.bookCover,
      quantity: qty,
      suggestedUnitCost: price,
      unitCost: price,
      totalCost: price * qty,
      status: 'requested' as const,
      supplierAccepted: false,
      managerConfirmed: false,
      createdAt: new Date().toLocaleDateString(),
      expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    };
    addSupplierOrder(order);
    setPlacingOrderFor(null);
    setIsCustomBook(false);
    setEditingItem(null);
    Alert.alert(
      '✅ Order Placed',
      `Order for ${qty} units of "${finalBookTitle}" sent to ${selectedSupplierName}.\n\nThe supplier will review and accept or adjust the price.`
    );
  };

  const handlePrint = async () => {
    const lowCount = inventory.filter(i => i.status === 'low-stock').length;
    const outCount = inventory.filter(i => i.status === 'out-of-stock').length;
    const total = inventory.reduce((s, i) => s + i.currentStock, 0);
    const summaryText = `Total Books: ${inventory.length}\nTotal Units: ${total}\nIn Stock: ${inventory.length - lowCount - outCount}\nLow Stock: ${lowCount}\nOut of Stock: ${outCount}`;
    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        @media print {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #16A085; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
          @page { margin: 20mm; }
        }
        @media screen {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #16A085; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
        }
      </style></head><body>
      <h1>Inventory Status Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${summaryText}</pre>
      <div class="footer">Text Book Centre &mdash; Inventory Management</div>
      </body></html>
    `;
    try {
      if (Platform.OS === 'web') {
        try {
          await Print.printAsync({ html });
          Alert.alert('✅ Generated', 'Inventory report was generated and sent to the print dialog.');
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
            console.log('printToFileAsync failed twice for inventory report:', secondErr);
            throw secondErr;
          }
        }
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Inventory Report', UTI: 'com.adobe.pdf' });
        } else {
          Alert.alert('✅ Saved', `Report saved to: ${uri}`);
        }
      }
    } catch (e: any) {
      const msg = e?.message ? ` (${e.message})` : '';
      Alert.alert('Error', `Could not generate report. Please try again.${msg}`);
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
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <TouchableOpacity onPress={() => openPlaceOrder(null)} style={styles.printBtn}>
            <BookPlus size={18} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handlePrint} style={styles.printBtn}>
            <Download size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(['all', 'low-stock', 'out-of-stock', 'order-releases'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'All Items' : f === 'low-stock' ? 'Low Stock' : f === 'out-of-stock' ? 'Out of Stock' : 'Order Releases'}
            </Text>
            {f === 'order-releases' && unreleasedOrders.length > 0 && (
              <View style={{ backgroundColor: '#C0392B', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>{unreleasedOrders.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filter === 'order-releases' ? (
          unreleasedOrders.map(order => (
            <View key={order.id} style={styles.releaseCard}>
              <View style={styles.releaseHeader}>
                <Text style={styles.releaseId}>Order #{order.id.slice(-6)}</Text>
                <Text style={styles.releaseCustomer}>{order.userName}</Text>
              </View>
              <Text style={styles.releaseDate}>Paid on {new Date(order.createdAt).toLocaleDateString()}</Text>
              <View style={styles.releaseItems}>
                {order.items.map((item, idx) => (
                  <Text key={idx} style={styles.releaseItemText}>
                    • {item.bookTitle} (Qty: {item.quantity})
                  </Text>
                ))}
              </View>
              <TouchableOpacity
                style={styles.releaseBtn}
                onPress={() => {
                  releaseOrderInventory(order.id, user?.id ?? '', user?.name ?? 'Inventory Manager');
                  Alert.alert('Success 🎉', `Order #${order.id.slice(-6)} has been released and stock has been automatically deducted!`);
                }}
              >
                <Package size={16} color="#FFFFFF" />
                <Text style={styles.releaseBtnText}>Release Order & Deduct Stock</Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          filtered.map(item => {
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
          })
        )}
        {filter === 'order-releases' && unreleasedOrders.length === 0 && (
          <Text style={styles.emptyText}>No paid orders pending release</Text>
        )}
        {filter !== 'order-releases' && filtered.length === 0 && (
          <Text style={styles.emptyText}>No items in this category</Text>
        )}
      </ScrollView>

      {/* ── Edit Stock Modal ─────────────────────────────── */}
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

                {(editingItem.status === 'low-stock' || editingItem.status === 'out-of-stock') && canManage && (
                  <TouchableOpacity
                    style={[styles.saveBtn, { backgroundColor: '#E67E22', marginTop: 10, flexDirection: 'row', gap: 8, justifyContent: 'center' }]}
                    onPress={() => openPlaceOrder(editingItem)}
                  >
                    <ShoppingCart size={16} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>Place Supplier Order</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Place Order Modal ─────────────────────────────── */}
      <Modal visible={!!placingOrderFor || isCustomBook} transparent animationType="slide" onRequestClose={() => { setPlacingOrderFor(null); setIsCustomBook(false); }}>
        <View style={styles.modalOverlay}>
          <ScrollView style={{ width: '100%' }} contentContainerStyle={{ padding: 24, justifyContent: 'center', flexGrow: 1 }}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Place Supplier Order</Text>
                <TouchableOpacity onPress={() => { setPlacingOrderFor(null); setIsCustomBook(false); }}>
                  <X size={22} color={Colors.text} />
                </TouchableOpacity>
              </View>

              {(placingOrderFor || isCustomBook) && (
                <>
                  {isCustomBook ? (
                    <>
                      <Text style={styles.inputLabel}>Custom Book Title</Text>
                      <TextInput
                        style={styles.input}
                        value={customBookTitle}
                        onChangeText={setCustomBookTitle}
                        placeholder="Enter book title"
                        placeholderTextColor={Colors.textMuted}
                      />
                    </>
                  ) : (
                    <>
                      <Text style={styles.modalBookTitle}>{placingOrderFor?.bookTitle}</Text>
                      <Text style={styles.modalCurrent}>Current stock: {placingOrderFor?.currentStock} units</Text>
                    </>
                  )}

                  <Text style={styles.inputLabel}>Supplier</Text>
                  {suppliers.length === 0 ? (
                    <Text style={[styles.modalCurrent, { color: '#C0392B', marginBottom: 8 }]}>No suppliers found. Add a supplier user first.</Text>
                  ) : (
                    <>
                      <TouchableOpacity
                        style={[styles.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                        onPress={() => setShowSupplierPicker(!showSupplierPicker)}
                      >
                        <Text style={{ color: selectedSupplierName ? Colors.text : Colors.textMuted, fontSize: 15 }}>
                          {selectedSupplierName || 'Select supplier…'}
                        </Text>
                        <ChevronDown size={16} color={Colors.textMuted} />
                      </TouchableOpacity>
                      {showSupplierPicker && (
                        <View style={styles.pickerDropdown}>
                          {suppliers.map(s => (
                            <TouchableOpacity
                              key={s.id}
                              style={[styles.pickerOption, selectedSupplierId === s.id && styles.pickerOptionActive]}
                              onPress={() => {
                                setSelectedSupplierId(s.id);
                                setSelectedSupplierName(s.name);
                                setShowSupplierPicker(false);
                              }}
                            >
                              <Text style={[styles.pickerOptionText, selectedSupplierId === s.id && { color: Colors.primary, fontWeight: '600' }]}>
                                {s.name}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </>
                  )}

                  <Text style={styles.inputLabel}>Quantity</Text>
                  <TextInput
                    style={styles.input}
                    value={orderQty}
                    onChangeText={setOrderQty}
                    keyboardType="numeric"
                    placeholder="e.g. 50"
                    placeholderTextColor={Colors.textMuted}
                  />

                  <Text style={styles.inputLabel}>Suggested Unit Price (KES)</Text>
                  <TextInput
                    style={styles.input}
                    value={orderPrice}
                    onChangeText={setOrderPrice}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 1200"
                    placeholderTextColor={Colors.textMuted}
                  />

                  {orderQty && orderPrice && !isNaN(Number(orderQty)) && !isNaN(Number(orderPrice)) && (
                    <View style={styles.totalPreview}>
                      <Text style={styles.totalPreviewLabel}>Estimated Total</Text>
                      <Text style={styles.totalPreviewValue}>
                        KES {(Number(orderQty) * Number(orderPrice)).toLocaleString('en-KE')}
                      </Text>
                    </View>
                  )}

                  <View style={styles.workflowNote}>
                    <Text style={styles.workflowNoteText}>
                      ℹ️  The supplier will review and may adjust the price. You&apos;ll confirm the final agreed price before they ship.
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.saveBtn, { marginTop: 16, flexDirection: 'row', gap: 8, justifyContent: 'center' }]}
                    onPress={handlePlaceOrder}
                  >
                    <ShoppingCart size={16} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>Send Order to Supplier</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>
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
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 24 },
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
  pickerDropdown: {
    backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.cardBorder, marginTop: 4, overflow: 'hidden',
  },
  pickerOption: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  pickerOptionActive: { backgroundColor: Colors.primary + '12' },
  pickerOptionText: { fontSize: 14, color: Colors.text },
  totalPreview: {
    backgroundColor: Colors.primary + '12', borderRadius: 12, padding: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16,
  },
  totalPreviewLabel: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' as const },
  totalPreviewValue: { fontSize: 18, fontWeight: '700' as const, color: Colors.primary },
  workflowNote: {
    backgroundColor: Colors.surfaceAlt, borderRadius: 10, padding: 12, marginTop: 16,
    borderLeftWidth: 3, borderLeftColor: Colors.primary,
  },
  workflowNoteText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: Colors.textLight, fontSize: 16, fontWeight: '600' as const },
  releaseCard: {
    backgroundColor: Colors.surface, borderRadius: 14, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  releaseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  releaseId: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  releaseCustomer: { fontSize: 12, color: Colors.textSecondary },
  releaseDate: { fontSize: 11, color: Colors.textMuted, marginTop: 4, marginBottom: 8 },
  releaseItems: { paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.divider, marginBottom: 12 },
  releaseItemRow: { marginVertical: 2 },
  releaseItemText: { fontSize: 13, color: Colors.text },
  releaseBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#2D6A4F', borderRadius: 10, paddingVertical: 12,
  },
  releaseBtnText: { fontSize: 13, fontWeight: '600' as const, color: '#FFFFFF' },
});

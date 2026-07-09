import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Trash2, ArrowLeftRight, Search } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { SwapListing } from '@/types';
import { hasPermission } from '@/config/roles';

export default function SwapModerationScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { swapListings, removeSwapListing } = useApp();
  const [search, setSearch] = useState('');
  const canModerate = hasPermission(user?.role, 'manage-swap');

  // Safety guard
  if (!canModerate) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.notFound}>
          <ArrowLeftRight size={50} color={Colors.border} />
          <Text style={styles.notFoundText}>Moderation access required</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const filteredListings = swapListings.filter(l =>
    l.book.title.toLowerCase().includes(search.toLowerCase()) ||
    l.book.author.toLowerCase().includes(search.toLowerCase()) ||
    l.ownerName.toLowerCase().includes(search.toLowerCase())
  );

  const handleDeleteListing = (listing: SwapListing) => {
    Alert.alert(
      'Remove Listing',
      `Are you sure you want to moderate and remove the listing "${listing.book.title}" created by ${listing.ownerName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            removeSwapListing(listing.id);
            Alert.alert('Moderated', 'The swap listing has been removed from the platform.');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Swap Moderation</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.searchRow}>
        <Search size={16} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by book title, author, owner name..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filteredListings}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <ArrowLeftRight size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No swap listings found</Text>
            <Text style={styles.emptySubtext}>Member swap listings will appear here once posted.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.listingCard}>
            <Image source={{ uri: item.book.coverImage }} style={styles.coverImage} contentFit="cover" />
            <View style={styles.listingInfo}>
              <Text style={styles.bookTitle} numberOfLines={1}>{item.book.title}</Text>
              <Text style={styles.bookAuthor}>by {item.book.author}</Text>
              <Text style={styles.ownerText}>Posted by: {item.ownerName}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Looking for: </Text>
                <Text style={styles.metaValue} numberOfLines={1}>{item.lookingFor}</Text>
              </View>
              <Text style={[styles.statusText, item.status === 'available' ? styles.statusAvailable : styles.statusPending]}>
                {item.status.toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteListing(item)}>
              <Trash2 size={18} color="#C0392B" />
            </TouchableOpacity>
          </View>
        )}
      />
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
  searchRow: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 12,
    backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 1, borderColor: Colors.cardBorder,
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: Colors.text },
  listContent: { padding: 16 },
  listingCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  coverImage: { width: 50, height: 72, borderRadius: 8 },
  listingInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  bookTitle: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  bookAuthor: { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  ownerText: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaLabel: { fontSize: 11, fontWeight: '500' as const, color: Colors.textSecondary },
  metaValue: { fontSize: 11, color: Colors.text, flex: 1 },
  statusText: { fontSize: 10, fontWeight: '700' as const, marginTop: 6, alignSelf: 'flex-start' },
  statusAvailable: { color: Colors.success },
  statusPending: { color: Colors.warning },
  deleteBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#FDECEA',
    alignItems: 'center', justifyContent: 'center',
  },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.textSecondary, marginTop: 16 },
  emptySubtext: { fontSize: 14, color: Colors.textMuted, marginTop: 4, textAlign: 'center' },
});

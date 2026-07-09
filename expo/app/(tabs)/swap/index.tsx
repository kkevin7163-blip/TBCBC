import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, ArrowLeftRight, Clock, CheckCircle } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { SwapListing } from '@/types';

const conditionColors: Record<string, string> = {
  'new': '#2D6A4F',
  'like-new': '#3B82F6',
  'good': '#D4A843',
  'fair': '#E67E22',
};

function SwapCard({ listing }: { listing: SwapListing }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const statusIcon = listing.status === 'available'
    ? <ArrowLeftRight size={13} color={Colors.success} />
    : listing.status === 'pending'
    ? <Clock size={13} color={Colors.warning} />
    : <CheckCircle size={13} color={Colors.textMuted} />;

  const statusLabel = listing.status === 'available' ? 'Available' : listing.status === 'pending' ? 'Pending' : 'Swapped';

  return (
    <Animated.View style={[styles.swapCard, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.swapCardInner}
        onPress={() => router.push(`/swap-detail?id=${listing.id}`)}
        onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
        activeOpacity={1}
      >
        <Image
          source={{ uri: listing.book.coverImage }}
          style={styles.swapCover}
          contentFit="cover"
          transition={300}
        />
        <View style={styles.swapInfo}>
          <View style={styles.swapTopRow}>
            <View style={[styles.conditionBadge, { backgroundColor: conditionColors[listing.book.condition] + '18' }]}>
              <Text style={[styles.conditionText, { color: conditionColors[listing.book.condition] }]}>
                {listing.book.condition}
              </Text>
            </View>
            <View style={styles.statusBadge}>
              {statusIcon}
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </View>
          <Text style={styles.swapTitle} numberOfLines={2}>{listing.book.title}</Text>
          <Text style={styles.swapAuthor}>{listing.book.author}</Text>
          <Text style={styles.swapOwner}>by {listing.ownerName}</Text>
          <Text style={styles.swapLooking} numberOfLines={1}>Looking for: {listing.lookingFor}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function SwapScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { swapListings } = useApp();
  const [filter, setFilter] = useState<'all' | 'mine'>('all');

  const filteredListings = filter === 'mine'
    ? swapListings.filter(l => l.ownerId === user?.id)
    : swapListings.filter(l => l.status !== 'swapped');

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Book Swap</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/create-swap')}
        >
          <Plus size={22} color={Colors.textLight} />
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All Listings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'mine' && styles.filterChipActive]}
          onPress={() => setFilter('mine')}
        >
          <Text style={[styles.filterText, filter === 'mine' && styles.filterTextActive]}>My Listings</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredListings}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <SwapCard listing={item} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <ArrowLeftRight size={50} color={Colors.border} />
            <Text style={styles.emptyTitle}>No swap listings</Text>
            <Text style={styles.emptySubtext}>
              {filter === 'mine' ? 'Create your first swap listing' : 'No books available for swap right now'}
            </Text>
          </View>
        }
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginTop: 12,
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.textLight,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  swapCard: {
    marginBottom: 16,
  },
  swapCardInner: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  swapCover: {
    width: 100,
    height: 150,
  },
  swapInfo: {
    flex: 1,
    padding: 14,
  },
  swapTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  conditionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  conditionText: {
    fontSize: 10,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  swapTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  swapAuthor: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  swapOwner: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500' as const,
    marginTop: 4,
  },
  swapLooking: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 6,
    fontStyle: 'italic' as const,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
});

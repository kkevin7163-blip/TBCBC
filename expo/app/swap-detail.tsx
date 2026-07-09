import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, MessageCircle, ArrowLeftRight, Clock, CheckCircle, XCircle, Trash2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';

const conditionColors: Record<string, string> = {
  'new': '#2D6A4F',
  'like-new': '#3B82F6',
  'good': '#D4A843',
  'fair': '#E67E22',
};

export default function SwapDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { swapListings, getSwapRequestsForListing, addSwapRequest, updateSwapRequestStatus, startConversation, removeSwapListing } = useApp();
  const [showRequestForm, setShowRequestForm] = useState<boolean>(false);
  const [offeredBook, setOfferedBook] = useState<string>('');
  const [requestMessage, setRequestMessage] = useState<string>('');

  const listing = swapListings.find(l => l.id === id);
  const requests = getSwapRequestsForListing(id ?? '');
  const isOwner = listing?.ownerId === user?.id;
  const hasRequested = requests.some(r => r.requesterId === user?.id);

  const handleDeleteListing = () => {
    if (!listing) return;
    Alert.alert(
      'Delete Listing',
      'Are you sure you want to delete this swap listing?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            removeSwapListing(listing.id);
            router.back();
            Alert.alert('Deleted', 'Your swap listing has been removed.');
          },
        },
      ]
    );
  };

  if (!listing) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Listing not found</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const handleSendRequest = () => {
    if (!offeredBook.trim() || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addSwapRequest({
      id: `req-${Date.now()}`,
      listingId: listing.id,
      requesterId: user.id,
      requesterName: user.name,
      offeredBookTitle: offeredBook.trim(),
      message: requestMessage.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    setShowRequestForm(false);
    setOfferedBook('');
    setRequestMessage('');
    Alert.alert('Request Sent', 'Your swap request has been sent to the owner.');
  };

  const handleAccept = (requestId: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateSwapRequestStatus(requestId, 'accepted');
    Alert.alert('Accepted', 'Swap request accepted! Contact the member to arrange the swap.');
  };

  const handleDecline = (requestId: string) => {
    updateSwapRequestStatus(requestId, 'declined');
  };

  const handleChat = () => {
    if (!user) return;
    const convId = startConversation(user.id, user.name, listing.ownerId, listing.ownerName);
    router.push(`/chat-room?id=${convId}`);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Swap Details</Text>
        {isOwner ? (
          <TouchableOpacity onPress={handleDeleteListing} style={styles.backButton}>
            <Trash2 size={20} color={Colors.error} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.bookSection}>
          <Image
            source={{ uri: listing.book.coverImage }}
            style={styles.coverImage}
            contentFit="cover"
            transition={300}
          />
          <View style={styles.bookInfo}>
            <Text style={styles.bookTitle}>{listing.book.title}</Text>
            <Text style={styles.bookAuthor}>{listing.book.author}</Text>
            <View style={styles.badgeRow}>
              <View style={[styles.conditionBadge, { backgroundColor: conditionColors[listing.book.condition] + '18' }]}>
                <Text style={[styles.conditionText, { color: conditionColors[listing.book.condition] }]}>
                  {listing.book.condition}
                </Text>
              </View>
              <View style={styles.genreBadge}>
                <Text style={styles.genreText}>{listing.book.genre}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Owner</Text>
            <Text style={styles.infoValue}>{listing.ownerName}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status</Text>
            <View style={styles.statusRow}>
              {listing.status === 'available' ? <ArrowLeftRight size={14} color={Colors.success} /> :
               listing.status === 'pending' ? <Clock size={14} color={Colors.warning} /> :
               <CheckCircle size={14} color={Colors.textMuted} />}
              <Text style={styles.infoValue}>{listing.status}</Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Looking for</Text>
            <Text style={styles.infoValue}>{listing.lookingFor}</Text>
          </View>
        </View>

        <View style={styles.descSection}>
          <Text style={styles.descTitle}>Description</Text>
          <Text style={styles.descText}>{listing.description}</Text>
        </View>

        {!isOwner && listing.status === 'available' && !hasRequested && (
          <View style={styles.actionSection}>
            {!showRequestForm ? (
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.primaryButton} onPress={() => setShowRequestForm(true)}>
                  <ArrowLeftRight size={18} color={Colors.textLight} />
                  <Text style={styles.primaryButtonText}>Request Swap</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton} onPress={handleChat}>
                  <MessageCircle size={18} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.requestForm}>
                <Text style={styles.formLabel}>Your book to offer</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. The Hobbit by Tolkien"
                  placeholderTextColor={Colors.textMuted}
                  value={offeredBook}
                  onChangeText={setOfferedBook}
                />
                <Text style={styles.formLabel}>Message (optional)</Text>
                <TextInput
                  style={[styles.formInput, styles.formTextArea]}
                  placeholder="Tell the owner about the book you're offering..."
                  placeholderTextColor={Colors.textMuted}
                  value={requestMessage}
                  onChangeText={setRequestMessage}
                  multiline
                />
                <View style={styles.formButtons}>
                  <TouchableOpacity style={styles.cancelButton} onPress={() => setShowRequestForm(false)}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.submitButton, !offeredBook.trim() && styles.submitButtonDisabled]}
                    onPress={handleSendRequest}
                    disabled={!offeredBook.trim()}
                  >
                    <Text style={styles.submitButtonText}>Send Request</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        {hasRequested && !isOwner && (
          <View style={styles.requestedBanner}>
            <Clock size={18} color={Colors.warning} />
            <Text style={styles.requestedText}>You have already requested this swap</Text>
          </View>
        )}

        {isOwner && requests.length > 0 && (
          <View style={styles.requestsSection}>
            <Text style={styles.requestsSectionTitle}>Swap Requests ({requests.length})</Text>
            {requests.map(req => (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <Text style={styles.requestName}>{req.requesterName}</Text>
                  <View style={styles.requestStatusBadge}>
                    <Text style={[
                      styles.requestStatusText,
                      req.status === 'accepted' && styles.requestStatusAccepted,
                      req.status === 'declined' && styles.requestStatusDeclined,
                    ]}>{req.status}</Text>
                  </View>
                </View>
                <Text style={styles.requestOffer}>Offering: {req.offeredBookTitle}</Text>
                {req.message ? <Text style={styles.requestMsg}>{req.message}</Text> : null}
                {req.status === 'pending' && (
                  <View style={styles.requestActions}>
                    <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(req.id)}>
                      <CheckCircle size={16} color={Colors.textLight} />
                      <Text style={styles.acceptBtnText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.declineBtn} onPress={() => handleDecline(req.id)}>
                      <XCircle size={16} color={Colors.error} />
                      <Text style={styles.declineBtnText}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontSize: 18,
    color: Colors.textSecondary,
    fontWeight: '600' as const,
  },
  backLink: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '500' as const,
    marginTop: 12,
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
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  bookSection: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  coverImage: {
    width: 110,
    height: 160,
    borderRadius: 12,
  },
  bookInfo: {
    flex: 1,
    marginLeft: 18,
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  bookAuthor: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  conditionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  conditionText: {
    fontSize: 11,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
  },
  genreBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Colors.surfaceAlt,
  },
  genreText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: Colors.text,
    textTransform: 'capitalize' as const,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: 6,
  },
  descSection: {
    marginBottom: 24,
  },
  descTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  descText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  actionSection: {
    marginBottom: 24,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  secondaryButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestForm: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: 12,
  },
  formInput: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  formTextArea: {
    minHeight: 80,
    textAlignVertical: 'top' as const,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  requestedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF8E7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  requestedText: {
    fontSize: 14,
    color: Colors.warning,
    fontWeight: '500' as const,
  },
  requestsSection: {
    marginBottom: 24,
  },
  requestsSectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 14,
  },
  requestCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 12,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  requestName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  requestStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.surfaceAlt,
  },
  requestStatusText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.warning,
    textTransform: 'capitalize' as const,
  },
  requestStatusAccepted: {
    color: Colors.success,
  },
  requestStatusDeclined: {
    color: Colors.error,
  },
  requestOffer: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  requestMsg: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 6,
    fontStyle: 'italic' as const,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  acceptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.success,
    borderRadius: 10,
    paddingVertical: 10,
  },
  acceptBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
  declineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  declineBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.error,
  },
});

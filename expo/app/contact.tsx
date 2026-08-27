import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  HelpCircle,
  CheckCircle2,
  BookOpen,
  ShoppingBag,
  Sparkles,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';

const INQUIRY_CATEGORIES = [
  'General Inquiry',
  'Library & Borrowing (Librarian)',
  'Book Orders & Delivery',
  'Book Swapping',
  'Events & Meetups',
  'Feedback & Suggestion',
];

export default function ContactScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { startConversation } = useApp();

  const [category, setCategory] = useState<string>('Library & Borrowing (Librarian)');
  const [name, setName] = useState<string>(user?.name ?? '');
  const [email, setEmail] = useState<string>(user?.email ?? '');
  const [phone, setPhone] = useState<string>(user?.phone ?? '');
  const [message, setMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<boolean>(false);

  const handleSubmit = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing Fields', 'Please fill in your name, email, and message before sending.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmittedSuccess(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Message Sent! 📬',
        `Thank you ${name.trim()}. Your inquiry regarding "${category}" has been received. Our team will get back to you at ${email.trim()} within 2-4 hours.`,
        [
          {
            text: 'OK',
            onPress: () => {
              setMessage('');
              setSubmittedSuccess(false);
            },
          },
        ]
      );
    }, 800);
  };

  const handleStartLibrarianChat = () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to chat with the librarian.');
      return;
    }
    const convId = startConversation(
      user.id,
      user.name,
      'librarian-1',
      'Clara Muthoni (Librarian)'
    );
    router.push(`/chat-room?id=${convId}&name=${encodeURIComponent('Clara Muthoni (Librarian)')}` as any);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Contact Us</Text>
        <TouchableOpacity onPress={() => router.push('/help' as any)} style={styles.helpBtn}>
          <HelpCircle size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerBadge}>
            <Sparkles size={14} color="#FFFFFF" />
            <Text style={styles.bannerBadgeText}>We&apos;re Here to Help</Text>
          </View>
          <Text style={styles.bannerTitle}>Get in Touch with TBC</Text>
          <Text style={styles.bannerSubtitle}>
            Have questions about book borrowing, order tracking, book swaps, or club membership? Send us a message or reach out through our official channels.
          </Text>
        </View>

        {/* Quick Contact Cards */}
        <View style={styles.contactCardsGrid}>
          <TouchableOpacity
            style={styles.contactCard}
            onPress={() => Alert.alert('Call Support', 'Phone lines open Mon–Sat 8am–7pm\n+254 700 123 456')}
            activeOpacity={0.8}
          >
            <View style={[styles.contactCardIcon, { backgroundColor: '#1B433215' }]}>
              <Phone size={20} color="#1B4332" />
            </View>
            <Text style={styles.contactCardLabel}>Phone Line</Text>
            <Text style={styles.contactCardValue}>+254 700 123 456</Text>
            <Text style={styles.contactCardSub}>Toll-Free Support</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactCard}
            onPress={() => Alert.alert('Email Support', 'support@textbookcentre.com\nhelp@textbookcentre.com')}
            activeOpacity={0.8}
          >
            <View style={[styles.contactCardIcon, { backgroundColor: '#0E749015' }]}>
              <Mail size={20} color="#0E7490" />
            </View>
            <Text style={styles.contactCardLabel}>Official Email</Text>
            <Text style={styles.contactCardValue} numberOfLines={1}>support@tbc.com</Text>
            <Text style={styles.contactCardSub}>Replies in 2–4 hrs</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Chat with Librarian */}
        <TouchableOpacity
          style={styles.librarianChatBanner}
          onPress={handleStartLibrarianChat}
          activeOpacity={0.85}
        >
          <View style={styles.librarianChatLeft}>
            <View style={styles.librarianChatIcon}>
              <BookOpen size={20} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.librarianChatTitle}>Chat with Club Librarian</Text>
              <Text style={styles.librarianChatSub}>
                Direct live message with Clara Muthoni for book recommendations & borrow status
              </Text>
            </View>
          </View>
          <MessageCircle size={20} color="#0E7490" />
        </TouchableOpacity>

        {/* Interactive Form */}
        <View style={styles.formContainer}>
          <Text style={styles.formSectionTitle}>Send Us a Message</Text>
          <Text style={styles.formSectionSub}>
            Fill out the form below and our team will respond directly to your email.
          </Text>

          {/* Category Picker */}
          <Text style={styles.fieldLabel}>Inquiry Topic *</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {INQUIRY_CATEGORIES.map(cat => {
              const isSelected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryPill, isSelected && styles.categoryPillSelected]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      isSelected && styles.categoryPillTextSelected,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Inputs */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Your Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Sarah Wairimu"
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Address *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. sarah@example.com"
              placeholderTextColor={Colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Phone Number (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. +254 712 345 678"
              placeholderTextColor={Colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Your Message *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Write your question, request, or feedback here..."
              placeholderTextColor={Colors.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={4}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Send size={18} color="#FFFFFF" />
            <Text style={styles.submitBtnText}>
              {isSubmitting ? 'Sending Message…' : 'Send Message'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Physical Office & Operating Hours */}
        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <MapPin size={20} color={Colors.primary} />
            <Text style={styles.locationTitle}>Club Headquarters & Library Hub</Text>
          </View>
          <Text style={styles.locationAddress}>
            4th Floor, TBC Literary Hub, Kimathi Street, Nairobi, Kenya
          </Text>

          <View style={styles.hoursRow}>
            <Clock size={16} color={Colors.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.hoursText}>Monday – Saturday: 8:00 AM – 7:00 PM</Text>
              <Text style={styles.hoursText}>Sunday & Public Holidays: 10:00 AM – 4:00 PM</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { paddingBottom: 30 },
  bannerCard: {
    backgroundColor: Colors.primary,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 20,
    padding: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  bannerBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  bannerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 19,
  },
  contactCardsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 16,
  },
  contactCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  contactCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  contactCardLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textMuted,
  },
  contactCardValue: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 2,
  },
  contactCardSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  librarianChatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0E749015',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0E749030',
  },
  librarianChatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  librarianChatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0E7490',
    alignItems: 'center',
    justifyContent: 'center',
  },
  librarianChatTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: '#0E7490',
  },
  librarianChatSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  formContainer: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  formSectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  formSectionSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    marginBottom: 16,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  categoryScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  categoryPillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  categoryPillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600' as const,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.text,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 8,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  locationCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  locationAddress: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  hoursRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  hoursText: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
});

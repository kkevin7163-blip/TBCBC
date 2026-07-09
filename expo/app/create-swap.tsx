import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { BookCondition, MyBook } from '@/types';

const conditions: { value: BookCondition; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

const coverImages = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&h=600&fit=crop',
];

export default function CreateSwapScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addSwapListing, addMyBook } = useApp();

  const [title, setTitle] = useState<string>('');
  const [author, setAuthor] = useState<string>('');
  const [genre, setGenre] = useState<string>('');
  const [condition, setCondition] = useState<BookCondition>('good');
  const [description, setDescription] = useState<string>('');
  const [lookingFor, setLookingFor] = useState<string>('');

  const handleCreate = () => {
    if (!title.trim() || !author.trim() || !genre.trim() || !lookingFor.trim()) {
      Alert.alert('Missing Info', 'Please fill in all required fields.');
      return;
    }
    if (!user) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const randomCover = coverImages[Math.floor(Math.random() * coverImages.length)];
    const newBook: MyBook = {
      id: `mb-${Date.now()}`,
      title: title.trim(),
      author: author.trim(),
      coverImage: randomCover,
      genre: genre.trim(),
      condition,
      availableForSwap: true,
      ownerId: user.id,
    };

    addMyBook(newBook);

    addSwapListing({
      id: `swap-${Date.now()}`,
      book: newBook,
      ownerId: user.id,
      ownerName: user.name,
      description: description.trim() || `${title} by ${author} in ${condition} condition.`,
      lookingFor: lookingFor.trim(),
      status: 'available',
      createdAt: new Date().toISOString(),
    });

    Alert.alert('Listed!', 'Your book has been listed for swap.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>List for Swap</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Book Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter book title"
          placeholderTextColor={Colors.textMuted}
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Author *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter author name"
          placeholderTextColor={Colors.textMuted}
          value={author}
          onChangeText={setAuthor}
        />

        <Text style={styles.label}>Genre *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Fiction, Sci-Fi, Self-Help"
          placeholderTextColor={Colors.textMuted}
          value={genre}
          onChangeText={setGenre}
        />

        <Text style={styles.label}>Condition *</Text>
        <View style={styles.conditionRow}>
          {conditions.map(c => (
            <TouchableOpacity
              key={c.value}
              style={[styles.conditionChip, condition === c.value && styles.conditionChipActive]}
              onPress={() => setCondition(c.value)}
            >
              {condition === c.value && <Check size={14} color={Colors.textLight} />}
              <Text style={[styles.conditionChipText, condition === c.value && styles.conditionChipTextActive]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe the book's condition, any notes..."
          placeholderTextColor={Colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>What are you looking for? *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Any fantasy or sci-fi book"
          placeholderTextColor={Colors.textMuted}
          value={lookingFor}
          onChangeText={setLookingFor}
        />

        <TouchableOpacity style={styles.createButton} onPress={handleCreate}>
          <Text style={styles.createButtonText}>Create Listing</Text>
        </TouchableOpacity>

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
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top' as const,
  },
  conditionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  conditionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  conditionChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  conditionChipText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  conditionChipTextActive: {
    color: Colors.textLight,
  },
  createButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.textLight,
  },
});

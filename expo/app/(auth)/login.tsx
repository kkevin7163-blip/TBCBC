import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { BookOpen, Mail, Lock, ArrowRight, ChevronDown } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';

const demoAccounts = [
  { email: 'reader@tbc.com', password: 'password123', label: 'Customer (Member)' },
  { email: 'librarian@tbc.com', password: 'password123', label: 'Librarian (Clara)' },
  { email: 'admin@tbc.com', password: 'admin123', label: 'Administrator' },
  { email: 'manager@tbc.com', password: 'password123', label: 'Manager' },
  { email: 'finance@tbc.com', password: 'password123', label: 'Finance Manager' },
  { email: 'supplier@tbc.com', password: 'password123', label: 'Supplier' },
  { email: 'inventory@tbc.com', password: 'password123', label: 'Inventory Manager' },
  { email: 'driver@tbc.com', password: 'password123', label: 'Driver' },
  { email: 'bob@tbc.com', password: 'password123', label: 'Supplier (Bob)' },
];

export default function LoginScreen() {
  const [email, setEmail] = useState<string>('reader@tbc.com');
  const [password, setPassword] = useState<string>('password123');
  const [localError, setLocalError] = useState<string>('');
  const [showAccounts, setShowAccounts] = useState<boolean>(false);
  const { login, isLoggingIn, loginError, resetPassword } = useAuth();
  const buttonScale = useRef(new Animated.Value(1)).current;

  const handleLogin = () => {
    if (!email.trim()) {
      setLocalError('Please enter your email');
      return;
    }
    if (!password.trim()) {
      setLocalError('Please enter your password');
      return;
    }
    setLocalError('');
    login({ email: email.trim(), password: password.trim() });
  };

  const fillAccount = (acc: typeof demoAccounts[0]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setShowAccounts(false);
    setLocalError('');
  };

  const displayError = localError || loginError;

  const handlePressIn = () => {
    Animated.spring(buttonScale, { toValue: 0.96, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(buttonScale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  const handleForgotPassword = () => {
    Alert.prompt(
      'Reset Password',
      'Enter your email address.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Next',
          onPress: (enteredEmail: string | undefined) => {
            if (!enteredEmail?.trim()) {
              Alert.alert('Error', 'Please enter a valid email address.');
              return;
            }
            Alert.prompt(
              'Reset Password',
              'Enter a new password (minimum 6 characters).',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Save Password',
                  onPress: async (newPassword: string | undefined) => {
                    if (!newPassword?.trim() || newPassword.trim().length < 6) {
                      Alert.alert('Error', 'Password must be at least 6 characters.');
                      return;
                    }
                    try {
                      await resetPassword(enteredEmail.trim(), newPassword.trim());
                      Alert.alert('Success', 'Your password has been updated. You can now use your new password to sign in.');
                    } catch (error) {
                      Alert.alert('Error', error instanceof Error ? error.message : 'Unable to update password.');
                    }
                  },
                },
              ],
              'secure-text' ,
              ''
            );
          },
        },
      ],
      'plain-text',
      email
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <BookOpen size={36} color={Colors.textLight} />
            </View>
          </View>
          <Text style={styles.appName}>Text Book Centre</Text>
          <Text style={styles.tagline}>Your literary journey starts here</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.title}>Welcome Back</Text>

          {displayError ? <Text style={styles.errorText}>{displayError}</Text> : null}

          <View style={styles.inputGroup}>
            <View style={styles.inputContainer}>
              <Mail size={20} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor={Colors.textMuted}
                value={email}
                onChangeText={(t) => { setEmail(t); setLocalError(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                testID="login-email"
              />
            </View>

            <View style={styles.inputContainer}>
              <Lock size={20} color={Colors.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={(t) => { setPassword(t); setLocalError(''); }}
                secureTextEntry
                testID="login-password"
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.forgotLink}
            onPress={handleForgotPassword}
            activeOpacity={0.7}
          >
            <Text style={styles.forgotLinkText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.credentialsHint}
            onPress={() => setShowAccounts(!showAccounts)}
            activeOpacity={0.7}
          >
            <View style={styles.hintHeader}>
              <Text style={styles.hintTitle}>Demo Accounts (tap to fill)</Text>
              <ChevronDown
                size={16}
                color={Colors.primary}
                style={{ transform: [{ rotate: showAccounts ? '180deg' : '0deg' }] }}
              />
            </View>
            {showAccounts && (
              <View style={styles.accountsList}>
                {demoAccounts.map((acc) => (
                  <TouchableOpacity
                    key={acc.email}
                    style={styles.accountItem}
                    onPress={() => fillAccount(acc)}
                  >
                    <View style={styles.accountInfo}>
                      <Text style={styles.accountLabel}>{acc.label}</Text>
                      <Text style={styles.accountEmail}>{acc.email}</Text>
                    </View>
                    <Text style={styles.accountPass}>{acc.password}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </TouchableOpacity>

          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity
              style={[styles.button, isLoggingIn && styles.buttonDisabled]}
              onPress={handleLogin}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={isLoggingIn}
              activeOpacity={0.9}
              testID="login-button"
            >
              <Text style={styles.buttonText}>
                {isLoggingIn ? 'Signing in...' : 'Sign In'}
              </Text>
              {!isLoggingIn && <ArrowRight size={20} color={Colors.textLight} />}
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Don&apos;t have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
              <Text style={styles.signupLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  appName: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  formContainer: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 28,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 20,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  inputGroup: {
    gap: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    paddingVertical: 16,
  },
  credentialsHint: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  hintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hintTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  accountsList: {
    marginTop: 12,
    gap: 8,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  accountInfo: {
    flex: 1,
  },
  accountLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  accountEmail: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  accountPass: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: Colors.textLight,
    fontSize: 16,
    fontWeight: '600' as const,
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  signupText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  signupLink: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 10,
    marginBottom: 4,
  },
  forgotLinkText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '500' as const,
  },
});

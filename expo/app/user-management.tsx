import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Modal, Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft, Shield, ChevronRight, X, FileText, Ban, CheckCircle2, Trash2, UserCheck,
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { User, UserRole } from '@/types';
import { ROLE_LIST, ROLE_CONFIGS, hasPermission } from '@/config/roles';

export default function UserManagementScreen() {
  const insets = useSafeAreaInsets();
  const { user, allUsers, assignUserRole, toggleUserSuspension, approveUser, deleteUser } = useAuth();
  const canManage = hasPermission(user?.role, 'manage-users');
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const handleRoleChange = (userId: string, role: UserRole) => {
    if (!editingUser) return;
    Alert.alert(
      'Change Role',
      `Assign "${editingUser.name}" as ${ROLE_CONFIGS[role].label}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Assign',
          onPress: () => {
            assignUserRole(userId, role);
            setEditingUser(null);
            Alert.alert('Role Updated', `${editingUser.name} is now ${ROLE_CONFIGS[role].label}`);
          },
        },
      ]
    );
  };

  const handleDelete = (u: User) => {
    if (u.id === user?.id) {
      Alert.alert('Not Allowed', 'You cannot delete your own account.');
      return;
    }
    Alert.alert(
      'Delete Account',
      `Permanently delete "${u.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteUser(u.id);
            setEditingUser(null);
            Alert.alert('Deleted', `${u.name}'s account has been permanently deleted.`);
          },
        },
      ]
    );
  };

  const handleApprove = (u: User) => {
    Alert.alert(
      'Approve Account',
      `Allow "${u.name}" to sign in and access the app?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: () => {
            approveUser(u.id);
            setEditingUser(null);
            Alert.alert('Approved', `${u.name}'s account has been approved.`);
          },
        },
      ]
    );
  };

  const handleToggleSuspension = (u: User) => {
    if (u.id === user?.id) {
      Alert.alert('Not Allowed', 'You cannot suspend your own account.');
      return;
    }
    const action = u.isSuspended ? 'unsuspend' : 'suspend';
    Alert.alert(
      u.isSuspended ? 'Unsuspend User' : 'Suspend User',
      `Are you sure you want to ${action} "${u.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: u.isSuspended ? 'Unsuspend' : 'Suspend',
          style: u.isSuspended ? 'default' : 'destructive',
          onPress: () => {
            toggleUserSuspension(u.id);
            setEditingUser(null);
            Alert.alert(
              'Done',
              u.isSuspended
                ? `${u.name}'s account has been reinstated.`
                : `${u.name}'s account has been suspended.`
            );
          },
        },
      ]
    );
  };

  const handlePrint = async () => {
    const staffUsers = allUsers.filter(u => u.role !== 'customer');
    const roleCounts = staffUsers.reduce((acc, u) => {
      acc[u.role] = (acc[u.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    let summary = `Total Staff/System Users: ${staffUsers.length}\n\n`;
    summary += `BY ROLE:\n`;
    Object.entries(roleCounts).forEach(([r, c]) => {
      summary += `- ${ROLE_CONFIGS[r as UserRole]?.label ?? r}: ${c}\n`;
    });
    summary += `\nSuspended: ${staffUsers.filter(u => u.isSuspended).length}\n\n`;
    summary += `USER DETAILS:\n\n`;
    staffUsers.forEach(u => {
      summary += `• ${u.name} (${u.email})\n  Role: ${ROLE_CONFIGS[u.role]?.label ?? u.role} | Status: ${u.isSuspended ? '⛔ Suspended' : '✅ Active'}\n\n`;
    });

    const html = `
      <!DOCTYPE html><html><head><meta charset="utf-8">
      <style>
        @media print {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #C0392B; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
          @page { margin: 20mm; }
        }
        @media screen {
          body { font-family: Arial, sans-serif; padding: 32px; color: #1a1a1a; }
          h1 { font-size: 22px; color: #C0392B; margin-bottom: 8px; }
          .meta { font-size: 13px; color: #666; margin-bottom: 24px; }
          pre { font-size: 15px; line-height: 1.8; white-space: pre-wrap; }
          .footer { margin-top: 40px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
        }
      </style></head><body>
      <h1>User Management Report</h1>
      <div class="meta">Generated: ${new Date().toLocaleString('en-KE')}</div>
      <pre>${summary}</pre>
      <div class="footer">Text Book Centre &mdash; Admin Report</div>
      </body></html>
    `;
    try {
      if (Platform.OS === 'web') {
        try {
          await Print.printAsync({ html });
          Alert.alert('✅ Generated', 'User report was generated and sent to the print dialog.');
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
            console.log('printToFileAsync failed twice for user report:', secondErr);
            throw secondErr;
          }
        }
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'User Report', UTI: 'com.adobe.pdf' });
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
        <Text style={styles.headerTitle}>User Management</Text>
        <TouchableOpacity onPress={handlePrint} style={styles.printBtn}>
          <FileText size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryBar}>
        <Text style={styles.summaryText}>{allUsers.length} total users</Text>
        <Text style={styles.summarySub}>
          {allUsers.filter(u => u.role === 'customer').length} members ·{' '}
          {allUsers.filter(u => u.role !== 'customer').length} staff
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {allUsers.map(u => {
          const roleCfg = ROLE_CONFIGS[u.role];
          return (
            <TouchableOpacity
              key={u.id}
              style={[styles.userCard, u.isSuspended && styles.userCardSuspended]}
              onPress={() => canManage ? setEditingUser(u) : undefined}
              activeOpacity={canManage ? 0.7 : 1}
            >
              <View style={[styles.userAvatar, { backgroundColor: u.isSuspended ? '#9E9E9E' : roleCfg.color }]}>
                <Text style={styles.userAvatarText}>{u.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{u.name}</Text>
                <Text style={styles.userEmail}>{u.email}</Text>
                {u.department && <Text style={styles.userDept}>{u.department}</Text>}
                {!u.isApproved && (
                  <Text style={styles.pendingLabel}>⏳ Pending Approval</Text>
                )}
                {u.isSuspended && (
                  <Text style={styles.suspendedLabel}>⛔ Account Suspended</Text>
                )}
              </View>
              <View style={styles.userRight}>
                <View style={[styles.userRolePill, { backgroundColor: (u.isSuspended ? '#9E9E9E' : roleCfg.color) + '18' }]}>
                  <Text style={[styles.userRoleText, { color: u.isSuspended ? '#9E9E9E' : roleCfg.color }]}>
                    {roleCfg.label.split(' ')[0]}
                  </Text>
                </View>
                {canManage && <ChevronRight size={16} color={Colors.textMuted} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal visible={!!editingUser} transparent animationType="fade" onRequestClose={() => setEditingUser(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage User</Text>
              <TouchableOpacity onPress={() => setEditingUser(null)}>
                <X size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
            {editingUser && (
              <>
                <View style={styles.modalUser}>
                  <View style={[styles.userAvatar, { backgroundColor: ROLE_CONFIGS[editingUser.role].color }]}>
                    <Text style={styles.userAvatarText}>{editingUser.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.modalUserName}>{editingUser.name}</Text>
                    <Text style={styles.modalUserEmail}>{editingUser.email}</Text>
                  </View>
                </View>

                {/* Suspension toggle — hidden for own account */}
                {editingUser.id !== user?.id && (
                  <>
                    {!editingUser.isApproved && (
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(editingUser)}>
                        <UserCheck size={16} color="#2D6A4F" />
                        <Text style={styles.approveBtnText}>Approve Account</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.suspendBtn, editingUser.isSuspended && styles.unsuspendBtn]}
                      onPress={() => handleToggleSuspension(editingUser)}
                    >
                      {editingUser.isSuspended
                        ? <CheckCircle2 size={16} color="#2D6A4F" />
                        : <Ban size={16} color="#C0392B" />
                      }
                      <Text style={[styles.suspendBtnText, editingUser.isSuspended && styles.unsuspendBtnText]}>
                        {editingUser.isSuspended ? 'Reinstate Account' : 'Suspend Account'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(editingUser)}
                    >
                      <Trash2 size={16} color="#7B1FA2" />
                      <Text style={styles.deleteBtnText}>Delete Account</Text>
                    </TouchableOpacity>
                  </>
                )}
                {editingUser.id === user?.id && (
                  <View style={styles.selfNote}>
                    <Text style={styles.selfNoteText}>⚙ This is your own account</Text>
                  </View>
                )}

                <Text style={styles.modalLabel}>Assign Role:</Text>
                <ScrollView style={styles.roleList} contentContainerStyle={styles.roleListContent} showsVerticalScrollIndicator={false}>
                  {ROLE_LIST.map(role => (
                    <TouchableOpacity
                      key={role.key}
                      style={[
                        styles.roleOption,
                        editingUser.role === role.key && styles.roleOptionActive,
                      ]}
                      onPress={() => handleRoleChange(editingUser.id, role.key)}
                    >
                      <View style={[styles.roleOptionDot, { backgroundColor: role.color }]} />
                      <View style={styles.roleOptionInfo}>
                        <Text style={styles.roleOptionLabel}>{role.label}</Text>
                        <Text style={styles.roleOptionDesc}>{role.description}</Text>
                      </View>
                      {editingUser.role === role.key && (
                        <Shield size={18} color={role.color} />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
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
  summaryBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 12, backgroundColor: Colors.surfaceAlt,
  },
  summaryText: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  summarySub: { fontSize: 13, color: Colors.textMuted },
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.cardBorder,
  },
  userCardSuspended: { opacity: 0.65, borderColor: '#E57373' },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  userAvatarText: { fontSize: 18, fontWeight: '700' as const, color: '#FFFFFF' },
  userInfo: { flex: 1, marginLeft: 12 },
  userName: { fontSize: 15, fontWeight: '600' as const, color: Colors.text },
  userEmail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  userDept: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  pendingLabel: { fontSize: 11, color: '#E67E22', fontWeight: '600' as const, marginTop: 2 },
  suspendedLabel: { fontSize: 11, color: '#C0392B', fontWeight: '600' as const, marginTop: 2 },
  userRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userRolePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  userRoleText: { fontSize: 11, fontWeight: '600' as const },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  modalUser: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16,
    paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  modalUserName: { fontSize: 16, fontWeight: '600' as const, color: Colors.text },
  modalUserEmail: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  approveBtn: {
    flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8,
    backgroundColor: '#E8F5E9', borderRadius: 10, paddingVertical: 12, marginBottom: 12,
    borderWidth: 1, borderColor: '#66BB6A',
  },
  approveBtnText: { fontSize: 14, fontWeight: '600' as const, color: '#2D6A4F' },
  suspendBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#FDECEA', borderRadius: 10, paddingVertical: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#E57373',
  },
  unsuspendBtn: { backgroundColor: '#E8F5E9', borderColor: '#66BB6A' },
  suspendBtnText: { fontSize: 14, fontWeight: '600' as const, color: '#C0392B' },
  unsuspendBtnText: { color: '#2D6A4F' },
  deleteBtn: {
    flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 8,
    backgroundColor: '#F3E5F5', borderRadius: 10, paddingVertical: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#CE93D8',
  },
  deleteBtnText: { fontSize: 14, fontWeight: '600' as const, color: '#7B1FA2' },
  modalLabel: { fontSize: 14, fontWeight: '600' as const, color: Colors.textSecondary, marginBottom: 10 },
  roleOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.surfaceAlt, borderRadius: 14, padding: 14,
    marginBottom: 8, borderWidth: 2, borderColor: 'transparent',
  },
  roleOptionActive: { borderColor: Colors.primary },
  roleOptionDot: { width: 12, height: 12, borderRadius: 6 },
  roleOptionInfo: { flex: 1 },
  roleOptionLabel: { fontSize: 14, fontWeight: '600' as const, color: Colors.text },
  roleOptionDesc: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  roleList: { maxHeight: 300, marginBottom: 6 },
  roleListContent: { paddingBottom: 12 },
  selfNote: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  selfNoteText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' as const },
});

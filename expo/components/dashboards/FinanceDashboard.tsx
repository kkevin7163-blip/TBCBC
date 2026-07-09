import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import {
  TrendingUp, TrendingDown, DollarSign, FileText,
  ShoppingBag, Receipt, ArrowDownRight, ArrowUpRight, Printer, ClipboardList,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { RoleBanner, StatTile, ActionCard, DashboardSection } from '@/components/DashboardShared';
import { FinancialTransaction } from '@/types';
import { formatKES, formatKESDecimal } from '@/utils/currency';

export default function FinanceDashboard() {
  const { user } = useAuth();
  const { transactions } = useApp();
  const { orders } = useAuth();

  const revenue = transactions.filter(t => t.type === 'revenue').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const refunds = transactions.filter(t => t.type === 'refund').reduce((s, t) => s + t.amount, 0);
  const netProfit = revenue - expenses - refunds;
  const unpaidOrders = orders.filter(o => o.paymentStatus === 'unpaid');

  const recentTxns = transactions.slice(0, 5);

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <RoleBanner
        roleLabel="Finance Manager"
        userName={user?.name ?? 'Finance'}
        roleColor="#8E44AD"
        icon={<DollarSign size={18} color="#8E44AD" />}
      />

      <View style={styles.profitCard}>
        <Text style={styles.profitLabel}>Net Profit (Current Month)</Text>
        <Text style={[styles.profitValue, { color: netProfit >= 0 ? '#2D6A4F' : '#C0392B' }]}>
          {netProfit >= 0 ? '+' : ''}{formatKESDecimal(netProfit)}
        </Text>
        <View style={styles.profitBreakdown}>
          <View style={styles.profitItem}>
            <ArrowUpRight size={16} color="#2D6A4F" />
            <Text style={styles.profitItemText}>Revenue: {formatKESDecimal(revenue)}</Text>
          </View>
          <View style={styles.profitItem}>
            <ArrowDownRight size={16} color="#E67E22" />
            <Text style={styles.profitItemText}>Expenses: {formatKESDecimal(expenses)}</Text>
          </View>
          <View style={styles.profitItem}>
            <ArrowDownRight size={16} color="#C0392B" />
            <Text style={styles.profitItemText}>Refunds: {formatKESDecimal(refunds)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <StatTile
          label="Unpaid Orders"
          value={unpaidOrders.length}
          icon={<ShoppingBag size={20} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/finance')}
        />
        <StatTile
          label="Transactions"
          value={transactions.length}
          icon={<Receipt size={20} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/finance')}
        />
        <StatTile
          label="Avg Order"
          value={formatKES(revenue > 0 ? (revenue / orders.length || 0) : 0)}
          icon={<TrendingUp size={20} color="#2D6A4F" />}
          color="#2D6A4F"
        />
      </View>

      <DashboardSection
        title="Recent Transactions"
        action={{ label: 'View All', onPress: () => router.push('/finance') }}
      >
        {recentTxns.map((txn) => (
          <TransactionRow key={txn.id} txn={txn} />
        ))}
      </DashboardSection>

      <DashboardSection title="Quick Actions">
        <ActionCard
          title="Track Payments"
          subtitle="View and update order payment statuses"
          icon={<ShoppingBag size={24} color="#E67E22" />}
          color="#E67E22"
          onPress={() => router.push('/finance')}
          badge={unpaidOrders.length > 0 ? `${unpaidOrders.length} unpaid` : undefined}
        />
        <ActionCard
          title="Orders Overview"
          subtitle="Monitor and update shipping statuses"
          icon={<ClipboardList size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/finance')}
          badge={`${orders.length}`}
        />
        <ActionCard
          title="All Transactions"
          subtitle="View complete financial transaction log"
          icon={<Receipt size={24} color="#8E44AD" />}
          color="#8E44AD"
          onPress={() => router.push('/finance')}
        />
        <ActionCard
          title="Print Financial Report"
          subtitle="Generate and print monthly financial summary"
          icon={<Printer size={24} color="#1B4332" />}
          color="#1B4332"
          onPress={() => router.push('/reports')}
        />
      </DashboardSection>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function TransactionRow({ txn }: { txn: FinancialTransaction }) {
  const isRevenue = txn.type === 'revenue';
  const color = isRevenue ? '#2D6A4F' : txn.type === 'refund' ? '#C0392B' : '#E67E22';
  return (
    <View style={styles.txnRow}>
      <View style={[styles.txnIcon, { backgroundColor: color + '18' }]}>
        {isRevenue ? <TrendingUp size={16} color={color} /> : <TrendingDown size={16} color={color} />}
      </View>
      <View style={styles.txnInfo}>
        <Text style={styles.txnDesc} numberOfLines={1}>{txn.description}</Text>
        <Text style={styles.txnDate}>{txn.date} - {txn.category}</Text>
      </View>
      <Text style={[styles.txnAmount, { color }]}>
        {isRevenue ? '+' : '-'}{formatKESDecimal(txn.amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  profitCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  profitLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500' as const,
  },
  profitValue: {
    fontSize: 32,
    fontWeight: '700' as const,
    marginTop: 6,
  },
  profitBreakdown: {
    marginTop: 14,
    gap: 8,
  },
  profitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profitItemText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 20,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  txnIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txnInfo: {
    flex: 1,
  },
  txnDesc: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: Colors.text,
  },
  txnDate: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: 15,
    fontWeight: '700' as const,
  },
});

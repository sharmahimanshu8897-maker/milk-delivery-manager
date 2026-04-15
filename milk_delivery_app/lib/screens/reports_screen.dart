import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/dashboard_provider.dart';
import '../providers/billing_provider.dart';
import '../providers/customer_provider.dart';
import '../utils/date_utils.dart';

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});

  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DashboardProvider>().loadDashboard();
      context.read<BillingProvider>().loadBilling();
      context.read<CustomerProvider>().loadCustomers();
    });
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Reports',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Color(0xFF18181B),
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'View daily, monthly, and summary reports.',
            style: TextStyle(
              fontSize: 14,
              color: Color(0xFF71717A),
            ),
          ),
          const SizedBox(height: 20),

          // Daily Report
          _buildReportCard(
            title: 'Daily Report',
            icon: Icons.today,
            child: Consumer<DashboardProvider>(
              builder: (context, provider, child) {
                final data = provider.data;
                if (data == null) {
                  return const Text('Loading...');
                }
                return Column(
                  children: [
                    _buildReportRow('Date', data.todayYmd),
                    _buildReportRow('Milk Delivered', '${data.totalMilkToday.toStringAsFixed(1)} L'),
                    _buildReportRow('Revenue', '₹ ${data.totalRevenueToday.toStringAsFixed(0)}'),
                    _buildReportRow('Customers Served', '${data.activeCustomersCount}'),
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 16),

          // Monthly Report
          _buildReportCard(
            title: 'Monthly Report',
            icon: Icons.calendar_month,
            child: Consumer<BillingProvider>(
              builder: (context, provider, child) {
                final period = provider.currentPeriod;
                if (period == null) {
                  return const Text('Loading...');
                }
                return Column(
                  children: [
                    _buildReportRow('Period', AppDateUtils.formatMonth(period.startYmd)),
                    _buildReportRow('Total Billed', '₹ ${provider.totalBilled.toStringAsFixed(0)}'),
                    _buildReportRow('Total Collected', '₹ ${provider.totalPaid.toStringAsFixed(0)}'),
                    _buildReportRow('Pending', '₹ ${provider.totalPending.toStringAsFixed(0)}'),
                    _buildReportRow('Collection Rate', 
                      provider.totalBilled > 0 
                        ? '${((provider.totalPaid / provider.totalBilled) * 100).toStringAsFixed(1)}%'
                        : '0%'
                    ),
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 16),

          // Pending Payments Report
          _buildReportCard(
            title: 'Pending Payments',
            icon: Icons.pending_actions,
            child: Consumer<BillingProvider>(
              builder: (context, provider, child) {
                final pendingInvoices = provider.invoices
                    .where((i) => i.status != 'paid')
                    .toList();
                
                if (pendingInvoices.isEmpty) {
                  return const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No pending payments! 🎉',
                      style: TextStyle(color: Colors.green),
                    ),
                  );
                }
                
                return Column(
                  children: pendingInvoices.map((invoice) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              invoice.customerName ?? 'Customer',
                              style: const TextStyle(fontWeight: FontWeight.w500),
                            ),
                          ),
                          Text(
                            '₹ ${invoice.amountDue.toStringAsFixed(0)}',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              color: Colors.orange,
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                );
              },
            ),
          ),
          const SizedBox(height: 16),

          // Customer Summary
          _buildReportCard(
            title: 'Customer Summary',
            icon: Icons.people,
            child: Consumer<CustomerProvider>(
              builder: (context, provider, child) {
                final customers = provider.customers;
                final active = customers.where((c) => c.status == 'active').length;
                final inactive = customers.where((c) => c.status == 'inactive').length;
                final totalDailyMilk = provider.activeCustomers
                    .fold<double>(0, (sum, c) => sum + c.milkQuantityPerDay);
                final avgPrice = provider.activeCustomers.isEmpty
                    ? 0.0
                    : provider.activeCustomers.fold<double>(0, (sum, c) => sum + c.pricePerUnit) /
                        provider.activeCustomers.length;
                
                return Column(
                  children: [
                    _buildReportRow('Total Customers', '${customers.length}'),
                    _buildReportRow('Active', '$active'),
                    _buildReportRow('Inactive', '$inactive'),
                    _buildReportRow('Daily Milk (Active)', '${totalDailyMilk.toStringAsFixed(1)} L'),
                    _buildReportRow('Avg Price/L', '₹ ${avgPrice.toStringAsFixed(0)}'),
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 16),

          // 7-Day Trend
          _buildReportCard(
            title: 'Last 7 Days',
            icon: Icons.trending_up,
            child: Consumer<DashboardProvider>(
              builder: (context, provider, child) {
                final data = provider.data;
                if (data == null || data.last7Days.isEmpty) {
                  return const Text('Loading...');
                }
                
                return Column(
                  children: data.last7Days.map((day) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                AppDateUtils.formatDateShort(day['date'] as String),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(color: Color(0xFF71717A)),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              '${(day['milk'] as num).toStringAsFixed(1)} L',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(width: 12),
                            Flexible(
                              child: Text(
                                '₹ ${(day['revenue'] as num).toStringAsFixed(0)}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.right,
                                style: const TextStyle(fontWeight: FontWeight.w500),
                              ),
                            ),
                          ],
                        ),
                    );
                  }).toList(),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReportCard({
    required String title,
    required IconData icon,
    required Widget child,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE4E4E7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Icon(icon, size: 20, color: const Color(0xFF18181B)),
                const SizedBox(width: 8),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF18181B),
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Padding(
            padding: const EdgeInsets.all(16),
            child: child,
          ),
        ],
      ),
    );
  }

  Widget _buildReportRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Color(0xFF71717A)),
            ),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.right,
              style: const TextStyle(
                fontWeight: FontWeight.w500,
                color: Color(0xFF18181B),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

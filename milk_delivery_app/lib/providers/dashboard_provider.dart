import 'package:flutter/foundation.dart';
import '../database/database_helper.dart';
import '../utils/date_utils.dart';

class DashboardData {
  final String todayYmd;
  final double totalMilkToday;
  final double totalRevenueToday;
  final int activeCustomersCount;
  final double totalPendingPayments;
  final List<Map<String, dynamic>> last7Days;

  DashboardData({
    required this.todayYmd,
    required this.totalMilkToday,
    required this.totalRevenueToday,
    required this.activeCustomersCount,
    required this.totalPendingPayments,
    required this.last7Days,
  });
}

class DashboardProvider with ChangeNotifier {
  final DatabaseHelper _db = DatabaseHelper.instance;
  
  DashboardData? _data;
  bool _isLoading = false;
  String? _error;

  DashboardData? get data => _data;
  bool get isLoading => _isLoading;
  String? get error => _error;

  Future<void> loadDashboard() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final todayYmd = AppDateUtils.todayYmd();
      final todayStats = await _db.getDailyStats(todayYmd);
      final activeCount = await _db.getActiveCustomersCount();
      final pendingPayments = await _db.getTotalPendingPayments();
      final last7Days = await _db.getLast7DaysStats();

      _data = DashboardData(
        todayYmd: todayYmd,
        totalMilkToday: todayStats['totalMilk'] as double,
        totalRevenueToday: todayStats['totalRevenue'] as double,
        activeCustomersCount: activeCount,
        totalPendingPayments: pendingPayments,
        last7Days: last7Days,
      );
      _error = null;
    } catch (e) {
      _error = 'Failed to load dashboard: $e';
      _data = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

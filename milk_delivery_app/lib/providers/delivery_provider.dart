import 'package:flutter/foundation.dart';
import '../database/database_helper.dart';
import '../models/delivery_override.dart';
import '../utils/date_utils.dart';

class DeliveryRow {
  final int customerId;
  final String customerName;
  final String? phone;
  final double quantity;
  final double pricePerUnit;
  final double amount;
  final bool hasOverride;
  final String? overrideNote;

  DeliveryRow({
    required this.customerId,
    required this.customerName,
    this.phone,
    required this.quantity,
    required this.pricePerUnit,
    required this.amount,
    required this.hasOverride,
    this.overrideNote,
  });
}

class DeliveriesData {
  final String date;
  final List<DeliveryRow> deliveries;
  final double totalMilk;
  final double totalRevenue;

  DeliveriesData({
    required this.date,
    required this.deliveries,
    required this.totalMilk,
    required this.totalRevenue,
  });
}

class DeliveryProvider with ChangeNotifier {
  final DatabaseHelper _db = DatabaseHelper.instance;
  
  DeliveriesData? _data;
  String _selectedDate = AppDateUtils.todayYmd();
  bool _isLoading = false;
  String? _error;

  DeliveriesData? get data => _data;
  String get selectedDate => _selectedDate;
  bool get isLoading => _isLoading;
  String? get error => _error;

  void setDate(String date) {
    _selectedDate = date;
    loadDeliveries();
  }

  Future<void> loadDeliveries() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final customers = await _db.getActiveCustomers();
      final overrides = await _db.getDeliveryOverridesForDate(_selectedDate);

      double totalMilk = 0;
      double totalRevenue = 0;
      final deliveries = <DeliveryRow>[];

      for (final customer in customers) {
        final override = overrides[customer.id];
        final qty = override?.quantity ?? customer.milkQuantityPerDay;
        final amount = qty * customer.pricePerUnit;

        totalMilk += qty;
        totalRevenue += amount;

        deliveries.add(DeliveryRow(
          customerId: customer.id!,
          customerName: customer.name,
          phone: customer.phone,
          quantity: qty,
          pricePerUnit: customer.pricePerUnit,
          amount: amount,
          hasOverride: override != null,
          overrideNote: override?.note,
        ));
      }

      _data = DeliveriesData(
        date: _selectedDate,
        deliveries: deliveries,
        totalMilk: totalMilk,
        totalRevenue: totalRevenue,
      );
      _error = null;
    } catch (e) {
      _error = 'Failed to load deliveries: $e';
      _data = null;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> saveOverride(int customerId, double quantity, String? note) async {
    try {
      final override = DeliveryOverride(
        customerId: customerId,
        date: _selectedDate,
        quantity: quantity,
        note: note,
      );
      await _db.upsertDeliveryOverride(override);
      await loadDeliveries();
      return true;
    } catch (e) {
      _error = 'Failed to save override: $e';
      notifyListeners();
      return false;
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

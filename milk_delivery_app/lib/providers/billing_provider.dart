import 'package:flutter/foundation.dart';
import '../database/database_helper.dart';
import '../models/billing_period.dart';
import '../models/invoice.dart';
import '../models/payment.dart';

class BillingProvider with ChangeNotifier {
  final DatabaseHelper _db = DatabaseHelper.instance;
  
  BillingPeriod? _currentPeriod;
  List<Invoice> _invoices = [];
  bool _isLoading = false;
  String? _error;

  BillingPeriod? get currentPeriod => _currentPeriod;
  List<Invoice> get invoices => _invoices;
  bool get isLoading => _isLoading;
  String? get error => _error;

  double get totalBilled => _invoices.fold(0, (sum, inv) => sum + inv.totalAmount);
  double get totalPaid => _invoices.fold(0, (sum, inv) => sum + inv.amountPaid);
  double get totalPending => totalBilled - totalPaid;

  Future<void> loadBilling() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _currentPeriod = await _db.getOrCreateCurrentBillingPeriod();
      
      if (_currentPeriod != null) {
        _invoices = await _db.getInvoicesByPeriod(_currentPeriod!.id!);
        
        // If no invoices exist, generate them for active customers
        if (_invoices.isEmpty) {
          await _generateInvoices();
          _invoices = await _db.getInvoicesByPeriod(_currentPeriod!.id!);
        }
      }
      
      _error = null;
    } catch (e) {
      _error = 'Failed to load billing: $e';
      _currentPeriod = null;
      _invoices = [];
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> _generateInvoices() async {
    if (_currentPeriod == null) return;

    final customers = await _db.getActiveCustomers();
    final overrides = await _db.getDeliveryOverridesInRange(
      _currentPeriod!.startYmd,
      _currentPeriod!.endYmd,
    );

    // Create override lookup map
    final overrideMap = <String, double>{};
    for (final o in overrides) {
      overrideMap['${o.customerId}_${o.date}'] = o.quantity;
    }

    // Calculate total for each customer
    final startDate = DateTime.parse(_currentPeriod!.startYmd);
    final endDate = DateTime.parse(_currentPeriod!.endYmd);
    final today = DateTime.now();
    final effectiveEnd = today.isBefore(endDate) ? today : endDate;

    for (final customer in customers) {
      double total = 0;
      var current = startDate;
      
      while (!current.isAfter(effectiveEnd)) {
        final dateStr = '${current.year}-${current.month.toString().padLeft(2, '0')}-${current.day.toString().padLeft(2, '0')}';
        
        // Skip dates before customer start
        if (!current.isBefore(customer.startDate)) {
          final qty = overrideMap['${customer.id}_$dateStr'] ?? customer.milkQuantityPerDay;
          total += qty * customer.pricePerUnit;
        }
        
        current = current.add(const Duration(days: 1));
      }

      if (total > 0) {
        final invoice = Invoice(
          billingPeriodId: _currentPeriod!.id!,
          customerId: customer.id!,
          totalAmount: total,
        );
        await _db.insertInvoice(invoice);
      }
    }
  }

  Future<bool> recordPayment({
    required int invoiceId,
    required double amount,
    String? method,
    String? note,
  }) async {
    try {
      final payment = Payment(
        invoiceId: invoiceId,
        amount: amount,
        method: method,
        note: note,
      );
      await _db.insertPayment(payment);
      await loadBilling();
      return true;
    } catch (e) {
      _error = 'Failed to record payment: $e';
      notifyListeners();
      return false;
    }
  }

  Future<bool> closePeriod() async {
    if (_currentPeriod == null) return false;
    
    try {
      await _db.closeBillingPeriod(_currentPeriod!.id!);
      await loadBilling();
      return true;
    } catch (e) {
      _error = 'Failed to close period: $e';
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshInvoices() async {
    if (_currentPeriod == null || _currentPeriod!.isClosed) return;
    
    // Recalculate invoices for open period
    await _generateInvoices();
    await loadBilling();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

import '../models/customer.dart';
import '../models/delivery_override.dart';
import 'date_utils.dart';

class BillingUtils {
  /// Calculate total amount for a customer in a billing period
  static double calculateCustomerTotal({
    required Customer customer,
    required String startYmd,
    required String endYmd,
    required Map<String, DeliveryOverride> overrides,
  }) {
    final dates = AppDateUtils.getDatesInRange(startYmd, endYmd);
    final customerStartYmd = AppDateUtils.toYmd(customer.startDate);
    
    double total = 0;
    
    for (final date in dates) {
      // Skip if customer hadn't started yet
      if (date.compareTo(customerStartYmd) < 0) continue;
      
      // Check for override
      final overrideKey = '${customer.id}_$date';
      final override = overrides[overrideKey];
      
      final qty = override?.quantity ?? customer.milkQuantityPerDay;
      total += qty * customer.pricePerUnit;
    }
    
    return total;
  }

  /// Get delivery quantity for a customer on a specific date
  static double getDeliveryQuantity({
    required Customer customer,
    required String date,
    DeliveryOverride? override,
  }) {
    return override?.quantity ?? customer.milkQuantityPerDay;
  }

  /// Format currency
  static String formatCurrency(double amount) {
    return '₹ ${amount.toStringAsFixed(0)}';
  }

  /// Get status color
  static String getStatusColor(String status) {
    switch (status) {
      case 'paid':
        return 'green';
      case 'partial':
        return 'amber';
      case 'unpaid':
      default:
        return 'red';
    }
  }
}

class Invoice {
  final int? id;
  final int billingPeriodId;
  final int customerId;
  final double totalAmount;
  final double amountPaid;
  final String status; // 'unpaid', 'partial', 'paid'
  final DateTime createdAt;
  final DateTime updatedAt;

  // Optional populated fields
  final String? customerName;
  final String? periodLabel;

  Invoice({
    this.id,
    required this.billingPeriodId,
    required this.customerId,
    required this.totalAmount,
    this.amountPaid = 0,
    this.status = 'unpaid',
    DateTime? createdAt,
    DateTime? updatedAt,
    this.customerName,
    this.periodLabel,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  double get amountDue => totalAmount - amountPaid;

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'billing_period_id': billingPeriodId,
      'customer_id': customerId,
      'total_amount': totalAmount,
      'amount_paid': amountPaid,
      'status': status,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  factory Invoice.fromMap(Map<String, dynamic> map) {
    return Invoice(
      id: map['id'] as int?,
      billingPeriodId: map['billing_period_id'] as int,
      customerId: map['customer_id'] as int,
      totalAmount: (map['total_amount'] as num).toDouble(),
      amountPaid: (map['amount_paid'] as num?)?.toDouble() ?? 0,
      status: map['status'] as String? ?? 'unpaid',
      createdAt: DateTime.parse(map['created_at'] as String),
      updatedAt: DateTime.parse(map['updated_at'] as String),
      customerName: map['customer_name'] as String?,
      periodLabel: map['period_label'] as String?,
    );
  }

  Invoice copyWith({
    int? id,
    int? billingPeriodId,
    int? customerId,
    double? totalAmount,
    double? amountPaid,
    String? status,
    DateTime? createdAt,
    DateTime? updatedAt,
    String? customerName,
    String? periodLabel,
  }) {
    return Invoice(
      id: id ?? this.id,
      billingPeriodId: billingPeriodId ?? this.billingPeriodId,
      customerId: customerId ?? this.customerId,
      totalAmount: totalAmount ?? this.totalAmount,
      amountPaid: amountPaid ?? this.amountPaid,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
      customerName: customerName ?? this.customerName,
      periodLabel: periodLabel ?? this.periodLabel,
    );
  }
}

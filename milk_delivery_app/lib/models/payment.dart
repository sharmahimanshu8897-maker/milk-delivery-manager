class Payment {
  final int? id;
  final int invoiceId;
  final double amount;
  final DateTime paidAt;
  final String? method;
  final String? note;
  final DateTime createdAt;
  final DateTime updatedAt;

  Payment({
    this.id,
    required this.invoiceId,
    required this.amount,
    DateTime? paidAt,
    this.method,
    this.note,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : paidAt = paidAt ?? DateTime.now(),
        createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'invoice_id': invoiceId,
      'amount': amount,
      'paid_at': paidAt.toIso8601String(),
      'method': method,
      'note': note,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  factory Payment.fromMap(Map<String, dynamic> map) {
    return Payment(
      id: map['id'] as int?,
      invoiceId: map['invoice_id'] as int,
      amount: (map['amount'] as num).toDouble(),
      paidAt: DateTime.parse(map['paid_at'] as String),
      method: map['method'] as String?,
      note: map['note'] as String?,
      createdAt: DateTime.parse(map['created_at'] as String),
      updatedAt: DateTime.parse(map['updated_at'] as String),
    );
  }

  Payment copyWith({
    int? id,
    int? invoiceId,
    double? amount,
    DateTime? paidAt,
    String? method,
    String? note,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return Payment(
      id: id ?? this.id,
      invoiceId: invoiceId ?? this.invoiceId,
      amount: amount ?? this.amount,
      paidAt: paidAt ?? this.paidAt,
      method: method ?? this.method,
      note: note ?? this.note,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}

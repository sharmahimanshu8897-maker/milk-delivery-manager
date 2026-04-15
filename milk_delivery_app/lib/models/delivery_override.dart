class DeliveryOverride {
  final int? id;
  final int customerId;
  final String date; // YYYY-MM-DD
  final double quantity;
  final String? note;
  final DateTime createdAt;
  final DateTime updatedAt;

  DeliveryOverride({
    this.id,
    required this.customerId,
    required this.date,
    required this.quantity,
    this.note,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'customer_id': customerId,
      'date': date,
      'quantity': quantity,
      'note': note,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  factory DeliveryOverride.fromMap(Map<String, dynamic> map) {
    return DeliveryOverride(
      id: map['id'] as int?,
      customerId: map['customer_id'] as int,
      date: map['date'] as String,
      quantity: (map['quantity'] as num).toDouble(),
      note: map['note'] as String?,
      createdAt: DateTime.parse(map['created_at'] as String),
      updatedAt: DateTime.parse(map['updated_at'] as String),
    );
  }

  DeliveryOverride copyWith({
    int? id,
    int? customerId,
    String? date,
    double? quantity,
    String? note,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return DeliveryOverride(
      id: id ?? this.id,
      customerId: customerId ?? this.customerId,
      date: date ?? this.date,
      quantity: quantity ?? this.quantity,
      note: note ?? this.note,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}

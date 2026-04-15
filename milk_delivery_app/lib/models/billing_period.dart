class BillingPeriod {
  final int? id;
  final String startYmd; // YYYY-MM-DD
  final String endYmd; // YYYY-MM-DD
  final bool isClosed;
  final DateTime? closedAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  BillingPeriod({
    this.id,
    required this.startYmd,
    required this.endYmd,
    this.isClosed = false,
    this.closedAt,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'start_ymd': startYmd,
      'end_ymd': endYmd,
      'is_closed': isClosed ? 1 : 0,
      'closed_at': closedAt?.toIso8601String(),
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  factory BillingPeriod.fromMap(Map<String, dynamic> map) {
    return BillingPeriod(
      id: map['id'] as int?,
      startYmd: map['start_ymd'] as String,
      endYmd: map['end_ymd'] as String,
      isClosed: (map['is_closed'] as int?) == 1,
      closedAt: map['closed_at'] != null
          ? DateTime.parse(map['closed_at'] as String)
          : null,
      createdAt: DateTime.parse(map['created_at'] as String),
      updatedAt: DateTime.parse(map['updated_at'] as String),
    );
  }

  BillingPeriod copyWith({
    int? id,
    String? startYmd,
    String? endYmd,
    bool? isClosed,
    DateTime? closedAt,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return BillingPeriod(
      id: id ?? this.id,
      startYmd: startYmd ?? this.startYmd,
      endYmd: endYmd ?? this.endYmd,
      isClosed: isClosed ?? this.isClosed,
      closedAt: closedAt ?? this.closedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}

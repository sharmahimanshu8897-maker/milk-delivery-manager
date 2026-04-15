class Customer {
  final int? id;
  final String name;
  final String? phone;
  final String? address;
  final double milkQuantityPerDay;
  final double pricePerUnit;
  final DateTime startDate;
  final String status; // 'active' or 'inactive'
  final bool isDeleted;
  final DateTime createdAt;
  final DateTime updatedAt;

  Customer({
    this.id,
    required this.name,
    this.phone,
    this.address,
    required this.milkQuantityPerDay,
    required this.pricePerUnit,
    required this.startDate,
    this.status = 'active',
    this.isDeleted = false,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'address': address,
      'milk_quantity_per_day': milkQuantityPerDay,
      'price_per_unit': pricePerUnit,
      'start_date': startDate.toIso8601String(),
      'status': status,
      'is_deleted': isDeleted ? 1 : 0,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  factory Customer.fromMap(Map<String, dynamic> map) {
    return Customer(
      id: map['id'] as int?,
      name: map['name'] as String,
      phone: map['phone'] as String?,
      address: map['address'] as String?,
      milkQuantityPerDay: (map['milk_quantity_per_day'] as num).toDouble(),
      pricePerUnit: (map['price_per_unit'] as num).toDouble(),
      startDate: DateTime.parse(map['start_date'] as String),
      status: map['status'] as String? ?? 'active',
      isDeleted: (map['is_deleted'] as int?) == 1,
      createdAt: DateTime.parse(map['created_at'] as String),
      updatedAt: DateTime.parse(map['updated_at'] as String),
    );
  }

  Customer copyWith({
    int? id,
    String? name,
    String? phone,
    String? address,
    double? milkQuantityPerDay,
    double? pricePerUnit,
    DateTime? startDate,
    String? status,
    bool? isDeleted,
    DateTime? createdAt,
    DateTime? updatedAt,
  }) {
    return Customer(
      id: id ?? this.id,
      name: name ?? this.name,
      phone: phone ?? this.phone,
      address: address ?? this.address,
      milkQuantityPerDay: milkQuantityPerDay ?? this.milkQuantityPerDay,
      pricePerUnit: pricePerUnit ?? this.pricePerUnit,
      startDate: startDate ?? this.startDate,
      status: status ?? this.status,
      isDeleted: isDeleted ?? this.isDeleted,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}

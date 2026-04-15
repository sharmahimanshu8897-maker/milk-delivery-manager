import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';
import '../models/customer.dart';
import '../models/billing_period.dart';
import '../models/invoice.dart';
import '../models/payment.dart';
import '../models/delivery_override.dart';

class DatabaseHelper {
  static final DatabaseHelper instance = DatabaseHelper._init();
  static Database? _database;

  DatabaseHelper._init();

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDB('milk_delivery.db');
    return _database!;
  }

  Future<Database> _initDB(String filePath) async {
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, filePath);

    return await openDatabase(
      path,
      version: 1,
      onCreate: _createDB,
    );
  }

  Future<void> _createDB(Database db, int version) async {
    await db.execute('''
      CREATE TABLE customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT,
        address TEXT,
        milk_quantity_per_day REAL NOT NULL,
        price_per_unit REAL NOT NULL,
        start_date TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        is_deleted INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    ''');

    await db.execute('''
      CREATE TABLE billing_periods (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        start_ymd TEXT NOT NULL UNIQUE,
        end_ymd TEXT NOT NULL,
        is_closed INTEGER DEFAULT 0,
        closed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    ''');

    await db.execute('''
      CREATE TABLE invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        billing_period_id INTEGER NOT NULL,
        customer_id INTEGER NOT NULL,
        total_amount REAL NOT NULL,
        amount_paid REAL DEFAULT 0,
        status TEXT DEFAULT 'unpaid',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (billing_period_id) REFERENCES billing_periods (id),
        FOREIGN KEY (customer_id) REFERENCES customers (id),
        UNIQUE (billing_period_id, customer_id)
      )
    ''');

    await db.execute('''
      CREATE TABLE payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        paid_at TEXT NOT NULL,
        method TEXT,
        note TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (invoice_id) REFERENCES invoices (id)
      )
    ''');

    await db.execute('''
      CREATE TABLE delivery_overrides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        quantity REAL NOT NULL,
        note TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers (id),
        UNIQUE (customer_id, date)
      )
    ''');

    // Create indexes
    await db.execute('CREATE INDEX idx_customers_status ON customers(status)');
    await db.execute('CREATE INDEX idx_customers_is_deleted ON customers(is_deleted)');
    await db.execute('CREATE INDEX idx_invoices_status ON invoices(status)');
    await db.execute('CREATE INDEX idx_delivery_overrides_date ON delivery_overrides(date)');
  }

  // ==================== CUSTOMER OPERATIONS ====================

  Future<int> insertCustomer(Customer customer) async {
    final db = await database;
    final map = customer.toMap();
    map.remove('id');
    return await db.insert('customers', map);
  }

  Future<List<Customer>> getCustomers({bool includeDeleted = false}) async {
    final db = await database;
    final where = includeDeleted ? null : 'is_deleted = 0';
    final result = await db.query('customers', where: where, orderBy: 'name ASC');
    return result.map((map) => Customer.fromMap(map)).toList();
  }

  Future<List<Customer>> getActiveCustomers() async {
    final db = await database;
    final result = await db.query(
      'customers',
      where: 'status = ? AND is_deleted = 0',
      whereArgs: ['active'],
      orderBy: 'name ASC',
    );
    return result.map((map) => Customer.fromMap(map)).toList();
  }

  Future<Customer?> getCustomerById(int id) async {
    final db = await database;
    final result = await db.query('customers', where: 'id = ?', whereArgs: [id]);
    if (result.isEmpty) return null;
    return Customer.fromMap(result.first);
  }

  Future<int> updateCustomer(Customer customer) async {
    final db = await database;
    return await db.update(
      'customers',
      customer.toMap(),
      where: 'id = ?',
      whereArgs: [customer.id],
    );
  }

  Future<int> deleteCustomer(int id) async {
    final db = await database;
    return await db.update(
      'customers',
      {'is_deleted': 1, 'updated_at': DateTime.now().toIso8601String()},
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // ==================== BILLING PERIOD OPERATIONS ====================

  Future<int> insertBillingPeriod(BillingPeriod period) async {
    final db = await database;
    final map = period.toMap();
    map.remove('id');
    return await db.insert('billing_periods', map);
  }

  Future<BillingPeriod?> getCurrentBillingPeriod() async {
    final db = await database;
    final result = await db.query(
      'billing_periods',
      where: 'is_closed = 0',
      orderBy: 'start_ymd DESC',
      limit: 1,
    );
    if (result.isEmpty) return null;
    return BillingPeriod.fromMap(result.first);
  }

  Future<BillingPeriod?> getOrCreateCurrentBillingPeriod() async {
    var period = await getCurrentBillingPeriod();
    if (period != null) return period;

    // Create new billing period for current month
    final now = DateTime.now();
    final startYmd = '${now.year}-${now.month.toString().padLeft(2, '0')}-01';
    final lastDay = DateTime(now.year, now.month + 1, 0).day;
    final endYmd = '${now.year}-${now.month.toString().padLeft(2, '0')}-${lastDay.toString().padLeft(2, '0')}';

    final newPeriod = BillingPeriod(startYmd: startYmd, endYmd: endYmd);
    final id = await insertBillingPeriod(newPeriod);
    return newPeriod.copyWith(id: id);
  }

  Future<List<BillingPeriod>> getBillingPeriods() async {
    final db = await database;
    final result = await db.query('billing_periods', orderBy: 'start_ymd DESC');
    return result.map((map) => BillingPeriod.fromMap(map)).toList();
  }

  Future<int> closeBillingPeriod(int id) async {
    final db = await database;
    return await db.update(
      'billing_periods',
      {
        'is_closed': 1,
        'closed_at': DateTime.now().toIso8601String(),
        'updated_at': DateTime.now().toIso8601String(),
      },
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // ==================== INVOICE OPERATIONS ====================

  Future<int> insertInvoice(Invoice invoice) async {
    final db = await database;
    final map = invoice.toMap();
    map.remove('id');
    return await db.insert('invoices', map, conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<List<Invoice>> getInvoicesByPeriod(int billingPeriodId) async {
    final db = await database;
    final result = await db.rawQuery('''
      SELECT i.*, c.name as customer_name
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      WHERE i.billing_period_id = ?
      ORDER BY c.name ASC
    ''', [billingPeriodId]);
    return result.map((map) => Invoice.fromMap(map)).toList();
  }

  Future<Invoice?> getInvoiceById(int id) async {
    final db = await database;
    final result = await db.query('invoices', where: 'id = ?', whereArgs: [id]);
    if (result.isEmpty) return null;
    return Invoice.fromMap(result.first);
  }

  Future<int> updateInvoice(Invoice invoice) async {
    final db = await database;
    return await db.update(
      'invoices',
      invoice.toMap(),
      where: 'id = ?',
      whereArgs: [invoice.id],
    );
  }

  Future<double> getTotalPendingPayments() async {
    final db = await database;
    final result = await db.rawQuery('''
      SELECT COALESCE(SUM(total_amount - amount_paid), 0) as pending
      FROM invoices
      WHERE status != 'paid'
    ''');
    return (result.first['pending'] as num?)?.toDouble() ?? 0;
  }

  // ==================== PAYMENT OPERATIONS ====================

  Future<int> insertPayment(Payment payment) async {
    final db = await database;
    final map = payment.toMap();
    map.remove('id');
    final paymentId = await db.insert('payments', map);

    // Update invoice
    final invoice = await getInvoiceById(payment.invoiceId);
    if (invoice != null) {
      final newAmountPaid = invoice.amountPaid + payment.amount;
      String newStatus = 'unpaid';
      if (newAmountPaid >= invoice.totalAmount) {
        newStatus = 'paid';
      } else if (newAmountPaid > 0) {
        newStatus = 'partial';
      }
      await updateInvoice(invoice.copyWith(
        amountPaid: newAmountPaid,
        status: newStatus,
      ));
    }

    return paymentId;
  }

  Future<List<Payment>> getPaymentsByInvoice(int invoiceId) async {
    final db = await database;
    final result = await db.query(
      'payments',
      where: 'invoice_id = ?',
      whereArgs: [invoiceId],
      orderBy: 'paid_at DESC',
    );
    return result.map((map) => Payment.fromMap(map)).toList();
  }

  // ==================== DELIVERY OVERRIDE OPERATIONS ====================

  Future<int> upsertDeliveryOverride(DeliveryOverride override) async {
    final db = await database;
    final map = override.toMap();
    map.remove('id');
    return await db.insert(
      'delivery_overrides',
      map,
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<DeliveryOverride?> getDeliveryOverride(int customerId, String date) async {
    final db = await database;
    final result = await db.query(
      'delivery_overrides',
      where: 'customer_id = ? AND date = ?',
      whereArgs: [customerId, date],
    );
    if (result.isEmpty) return null;
    return DeliveryOverride.fromMap(result.first);
  }

  Future<Map<int, DeliveryOverride>> getDeliveryOverridesForDate(String date) async {
    final db = await database;
    final result = await db.query(
      'delivery_overrides',
      where: 'date = ?',
      whereArgs: [date],
    );
    final map = <int, DeliveryOverride>{};
    for (final row in result) {
      final override = DeliveryOverride.fromMap(row);
      map[override.customerId] = override;
    }
    return map;
  }

  Future<List<DeliveryOverride>> getDeliveryOverridesInRange(String startDate, String endDate) async {
    final db = await database;
    final result = await db.query(
      'delivery_overrides',
      where: 'date >= ? AND date <= ?',
      whereArgs: [startDate, endDate],
      orderBy: 'date ASC',
    );
    return result.map((map) => DeliveryOverride.fromMap(map)).toList();
  }

  // ==================== DASHBOARD / REPORTS ====================

  Future<int> getActiveCustomersCount() async {
    final db = await database;
    final result = await db.rawQuery('''
      SELECT COUNT(*) as count FROM customers 
      WHERE status = 'active' AND is_deleted = 0
    ''');
    return (result.first['count'] as int?) ?? 0;
  }

  Future<Map<String, dynamic>> getDailyStats(String date) async {
    final customers = await getActiveCustomers();
    final overrides = await getDeliveryOverridesForDate(date);

    double totalMilk = 0;
    double totalRevenue = 0;

    for (final customer in customers) {
      final override = overrides[customer.id];
      final qty = override?.quantity ?? customer.milkQuantityPerDay;
      totalMilk += qty;
      totalRevenue += qty * customer.pricePerUnit;
    }

    return {
      'totalMilk': totalMilk,
      'totalRevenue': totalRevenue,
      'customersCount': customers.length,
    };
  }

  Future<List<Map<String, dynamic>>> getLast7DaysStats() async {
    final List<Map<String, dynamic>> stats = [];
    final now = DateTime.now();

    for (int i = 6; i >= 0; i--) {
      final date = now.subtract(Duration(days: i));
      final dateStr = '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
      final dayStats = await getDailyStats(dateStr);
      stats.add({
        'date': dateStr,
        'milk': dayStats['totalMilk'],
        'revenue': dayStats['totalRevenue'],
      });
    }

    return stats;
  }

  Future<void> close() async {
    final db = await database;
    await db.close();
  }
}

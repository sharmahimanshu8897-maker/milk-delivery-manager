import 'package:flutter/foundation.dart';
import '../database/database_helper.dart';
import '../models/customer.dart';

class CustomerProvider with ChangeNotifier {
  final DatabaseHelper _db = DatabaseHelper.instance;
  
  List<Customer> _customers = [];
  bool _isLoading = false;
  String? _error;

  List<Customer> get customers => _customers;
  bool get isLoading => _isLoading;
  String? get error => _error;

  List<Customer> get activeCustomers => 
      _customers.where((c) => c.status == 'active').toList();

  Future<void> loadCustomers() async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _customers = await _db.getCustomers();
      _error = null;
    } catch (e) {
      _error = 'Failed to load customers: $e';
      _customers = [];
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> addCustomer(Customer customer) async {
    try {
      await _db.insertCustomer(customer);
      await loadCustomers();
      return true;
    } catch (e) {
      _error = 'Failed to add customer: $e';
      notifyListeners();
      return false;
    }
  }

  Future<bool> updateCustomer(Customer customer) async {
    try {
      await _db.updateCustomer(customer);
      await loadCustomers();
      return true;
    } catch (e) {
      _error = 'Failed to update customer: $e';
      notifyListeners();
      return false;
    }
  }

  Future<bool> deleteCustomer(int id) async {
    try {
      await _db.deleteCustomer(id);
      await loadCustomers();
      return true;
    } catch (e) {
      _error = 'Failed to delete customer: $e';
      notifyListeners();
      return false;
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

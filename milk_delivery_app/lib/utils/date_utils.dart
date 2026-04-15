import 'package:intl/intl.dart';

class AppDateUtils {
  static String toYmd(DateTime date) {
    return DateFormat('yyyy-MM-dd').format(date);
  }

  static String todayYmd() {
    return toYmd(DateTime.now());
  }

  static DateTime parseYmd(String ymd) {
    return DateTime.parse(ymd);
  }

  static String formatDate(DateTime date) {
    return DateFormat('dd MMM yyyy').format(date);
  }

  static String formatDateShort(String ymd) {
    final date = parseYmd(ymd);
    return DateFormat('dd MMM').format(date);
  }

  static String formatMonth(String ymd) {
    final date = parseYmd(ymd);
    return DateFormat('MMMM yyyy').format(date);
  }

  static String getMonthStart(DateTime date) {
    return '${date.year}-${date.month.toString().padLeft(2, '0')}-01';
  }

  static String getMonthEnd(DateTime date) {
    final lastDay = DateTime(date.year, date.month + 1, 0).day;
    return '${date.year}-${date.month.toString().padLeft(2, '0')}-${lastDay.toString().padLeft(2, '0')}';
  }

  static int getDaysInMonth(int year, int month) {
    return DateTime(year, month + 1, 0).day;
  }

  static List<String> getDatesInRange(String startYmd, String endYmd) {
    final start = parseYmd(startYmd);
    final end = parseYmd(endYmd);
    final dates = <String>[];
    
    var current = start;
    while (!current.isAfter(end)) {
      dates.add(toYmd(current));
      current = current.add(const Duration(days: 1));
    }
    
    return dates;
  }
}

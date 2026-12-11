import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/painting.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

List<Map<String, dynamic>> readVerses(String path) {
  final raw = File(path).readAsStringSync();
  final decoded = jsonDecode(raw.startsWith('\uFEFF') ? raw.substring(1) : raw);
  final list = decoded is List ? decoded : (decoded as Map).values.whereType<List>().single;
  return list.map((row) => Map<String, dynamic>.from(row as Map)).toList();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  for (var candidate = 0; candidate < 2; candidate++) {
    testWidgets('candidate $candidate: all 604 pages flow RTL at three widths', (tester) async {
      final root = Platform.environment['ITQAN_ASSET_DIR']!;
      final family = 'ItqanCandidate$candidate';
      final bytes = File('$root/candidate_$candidate.ttf').readAsBytesSync();
      final loader = FontLoader(family)..addFont(Future.value(ByteData.sublistView(bytes)));
      await loader.load();
      final rows = readVerses('$root/candidate_$candidate.json');
      expect(rows.length, 6236);
      final pages = <int, List<String>>{};
      final keys = <String>{};
      for (final row in rows) {
        final page = int.parse(row['page'].toString());
        final key = "${row['sura_no']}:${row['aya_no']}";
        expect(keys.add(key), isTrue);
        final text = row['aya_text'] as String;
        expect(text.trim(), isNotEmpty);
        pages.putIfAbsent(page, () => []).add(text);
      }
      expect(pages.keys.toSet(), Set<int>.from(List.generate(604, (i) => i + 1)));
      for (final width in [320.0, 390.0, 600.0]) {
        var minLines = 1 << 30;
        var maxLines = 0;
        var totalLines = 0;
        for (var page = 1; page <= 604; page++) {
          final painter = TextPainter(
            text: TextSpan(text: pages[page]!.join(' '),
              style: TextStyle(fontFamily: family, fontSize: 22)),
            textDirection: TextDirection.rtl,
            textAlign: TextAlign.right,
          );
          try {
            painter.layout(maxWidth: width);
            expect(painter.height.isFinite && painter.height > 0, isTrue, reason: 'page $page');
            final lines = painter.computeLineMetrics();
            expect(lines, isNotEmpty, reason: 'page $page');
            for (final line in lines) {
              expect(line.width.isFinite && line.height.isFinite, isTrue);
              expect(line.width, lessThanOrEqualTo(width + 0.5), reason: 'page $page overflow');
            }
            if (lines.length < minLines) minLines = lines.length;
            if (lines.length > maxLines) maxLines = lines.length;
            totalLines += lines.length;
          } finally {
            painter.dispose();
          }
        }
        // No Quran text, font files, screenshots, or raw assets in CI output.
        print(jsonEncode({'candidate': candidate, 'width': width, 'pages': 604,
          'min_flow_lines': minLines, 'max_flow_lines': maxLines, 'total_flow_lines': totalLines}));
      }
    }, timeout: const Timeout(Duration(minutes: 4)));
  }
}

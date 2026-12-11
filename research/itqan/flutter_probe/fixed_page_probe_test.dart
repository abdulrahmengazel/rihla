import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'fixed_page_probe.dart';

void main() {
  for (final page in [1, 2, 3, 604]) {
    for (final width in [320.0, 390.0, 600.0]) {
      testWidgets('synthetic fixed page $page width $width', (tester) async {
        final lines = List.generate(page <= 2 ? 8 : 15,
          (i) => List.filled(i + 1, 'اختبار').join(' '));
        await tester.pumpWidget(MaterialApp(home: Scaffold(body: Center(
          child: SizedBox(width: width, height: 480,
            child: FixedPageProbe(page: page, lines: lines, fontFamily: 'Ahem'))))));
        expect(tester.takeException(), isNull);
        double previousY = -1;
        for (var i = 0; i < lines.length; i++) {
          final finder = find.byKey(ValueKey('fixed-line-$i'));
          final text = tester.widget<Text>(finder);
          expect(text.data, lines[i]);
          expect(text.maxLines, 1);
          expect(text.softWrap, false);
          expect(text.textDirection, TextDirection.rtl);
          final y = tester.getCenter(finder).dy;
          expect(y, greaterThan(previousY));
          previousY = y;
        }
      });
    }
  }

  testWidgets('reject incomplete line model', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: FixedPageProbe(
      page: 3, lines: ['اختبار'], fontFamily: 'Ahem')));
    expect(tester.takeException(), isA<FormatException>());
  });
}

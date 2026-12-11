import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'plain_reader.dart';

class RejectNetwork implements HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) =>
      throw StateError('Network prohibited in local-reader test');

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (var candidate = 0; candidate < 2; candidate++) {
    late LocalQuran repository;
    final family = 'LocalReaderCandidate$candidate';
    setUpAll(() async {
      final root = Platform.environment['ITQAN_ASSET_DIR']!;
      final data = File('$root/candidate_$candidate.json').readAsStringSync();
      final font = File('$root/candidate_$candidate.ttf').readAsBytesSync();
      final loader = FontLoader(family)..addFont(Future.value(ByteData.sublistView(font)));
      await loader.load();
      repository = LocalQuran.fromJson(data);
    });

    test('candidate $candidate: local data covers all pages and rejects invalid input', () {
      var verses = 0;
      for (var page = 1; page <= 604; page++) {
        final list = repository.verses(page);
        expect(list, isNotEmpty);
        expect(list.every((text) => text.trim().isNotEmpty), isTrue);
        verses += list.length;
      }
      expect(verses, 6236);
      expect(() => repository.verses(0), throwsRangeError);
      expect(() => repository.verses(605), throwsRangeError);
      expect(() => LocalQuran.fromJson('[]'), throwsFormatException);
      expect(() => repository.verses(1).clear(), throwsUnsupportedError);
    });

    testWidgets('candidate $candidate: local reader RTL navigation and boundaries', (tester) async {
      final previous = HttpOverrides.current;
      HttpOverrides.global = RejectNetwork();
      try {
        await tester.pumpWidget(MaterialApp(home: PlainReaderProbe(
          repository: repository, fontFamily: family)));
        final textFinder = find.byKey(const Key('page-text'));
        expect(tester.widget<Text>(textFinder).data, repository.verses(1).join(' '));
        expect(tester.widget<Text>(textFinder).textDirection, TextDirection.rtl);
        expect(tester.widget<TextButton>(find.byKey(const Key('previous-page'))).onPressed, isNull);
        await tester.tap(find.byKey(const Key('next-page')));
        await tester.pumpAndSettle();
        expect(tester.widget<Text>(textFinder).data, repository.verses(2).join(' '));
        await tester.tap(find.byKey(const Key('previous-page')));
        await tester.pumpAndSettle();
        expect(tester.widget<Text>(textFinder).data, repository.verses(1).join(' '));
        for (final page in [236,262,451,482,604]) {
          await tester.pumpWidget(MaterialApp(home: PlainReaderProbe(
            key: ValueKey(page), repository: repository, fontFamily: family,
            initialPage: page)));
          await tester.pumpAndSettle();
          expect(tester.widget<Text>(textFinder).data, repository.verses(page).join(' '));
          expect(tester.takeException(), isNull);
        }
        expect(tester.widget<TextButton>(find.byKey(const Key('next-page'))).onPressed, isNull);
      } finally {
        HttpOverrides.global = previous;
      }
    });
  }
}

import 'dart:convert';
import 'package:flutter/material.dart';

/// Research-only flowing page reader. Not a printed 1441 facsimile.
class LocalQuran {
  final Map<int, List<String>> _pages;
  LocalQuran._(this._pages);

  factory LocalQuran.fromJson(String raw) {
    final decoded = jsonDecode(raw.startsWith('\uFEFF') ? raw.substring(1) : raw);
    final rows = decoded is List ? decoded : (decoded as Map).values.whereType<List>().single;
    final pages = <int, List<String>>{};
    final keys = <String>{};
    var previousPage = 0;
    for (final row in rows) {
      final page = int.parse(row['page'].toString());
      final surah = int.parse(row['sura_no'].toString());
      final ayah = int.parse(row['aya_no'].toString());
      final text = row['aya_text'] as String;
      if (page < 1 || page > 604 || page < previousPage ||
          surah < 1 || surah > 114 || ayah < 1 || ayah > 286 ||
          !keys.add('$surah:$ayah') || text.trim().isEmpty) {
        throw const FormatException('Invalid Quran data');
      }
      previousPage = page;
      pages.putIfAbsent(page, () => []).add(text);
    }
    if (keys.length != 6236 || pages.length != 604 ||
        List.generate(604, (i) => i + 1).any((p) => !pages.containsKey(p))) {
      throw const FormatException('Incomplete Quran data');
    }
    return LocalQuran._(Map.unmodifiable(pages.map((p, verses) =>
      MapEntry(p, List<String>.unmodifiable(verses)))));
  }

  List<String> verses(int page) {
    if (!_pages.containsKey(page)) throw RangeError.range(page, 1, 604);
    return _pages[page]!;
  }
}

class PlainReaderProbe extends StatefulWidget {
  final LocalQuran repository;
  final String fontFamily;
  final int initialPage;
  const PlainReaderProbe({super.key, required this.repository,
    required this.fontFamily, this.initialPage = 1});

  @override
  State<PlainReaderProbe> createState() => _PlainReaderProbeState();
}

class _PlainReaderProbeState extends State<PlainReaderProbe> {
  late int _page;
  @override
  void initState() {
    super.initState();
    _page = widget.initialPage;
    widget.repository.verses(_page);
  }

  void _navigate(int delta) {
    final target = _page + delta;
    if (target >= 1 && target <= 604) setState(() => _page = target);
  }

  @override
  Widget build(BuildContext context) => Directionality(
    textDirection: TextDirection.rtl,
    child: Scaffold(
      appBar: AppBar(title: const Text('رحلة — نموذج بحثي')),
      body: Column(children: [
        const Text('عرض نصي تجريبي، غير مطابق لتخطيط المصحف المطبوع'),
        Text('الصفحة $_page من 604', key: const Key('page-label')),
        Expanded(child: SingleChildScrollView(
          key: ValueKey(_page),
          padding: const EdgeInsets.all(16),
          child: Text(widget.repository.verses(_page).join(' '),
            key: const Key('page-text'), textDirection: TextDirection.rtl,
            style: TextStyle(fontFamily: widget.fontFamily, fontSize: 22)),
        )),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          TextButton(key: const Key('previous-page'),
            onPressed: _page > 1 ? () => _navigate(-1) : null,
            child: const Text('السابقة')),
          TextButton(key: const Key('next-page'),
            onPressed: _page < 604 ? () => _navigate(1) : null,
            child: const Text('التالية')),
        ]),
      ]),
    ),
  );
}

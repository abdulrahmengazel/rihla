import 'package:flutter/material.dart';

/// Layout-only research widget. Accepts already verified lines; never splits verses.
class FixedPageProbe extends StatelessWidget {
  final int page;
  final List<String> lines;
  final String fontFamily;
  const FixedPageProbe({super.key, required this.page, required this.lines,
    required this.fontFamily});

  @override
  Widget build(BuildContext context) {
    if (page < 1 || page > 604 ||
        lines.length != (page <= 2 ? 8 : 15) ||
        lines.any((line) => line.trim().isEmpty || line.contains('\n') || line.contains('\r'))) {
      throw const FormatException('Invalid fixed-page line model');
    }
    return Directionality(
      textDirection: TextDirection.rtl,
      child: LayoutBuilder(builder: (context, bounds) {
        if (!bounds.hasBoundedHeight || !bounds.hasBoundedWidth ||
            bounds.maxHeight <= 0 || bounds.maxWidth <= 0) {
          throw StateError('Fixed page requires finite positive dimensions');
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (var i = 0; i < lines.length; i++)
              Expanded(child: Center(child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(lines[i], key: ValueKey('fixed-line-$i'),
                  textDirection: TextDirection.rtl, maxLines: 1,
                  softWrap: false, style: TextStyle(fontFamily: fontFamily, fontSize: 22)),
              ))),
          ],
        );
      }),
    );
  }
}

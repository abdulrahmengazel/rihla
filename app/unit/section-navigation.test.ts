import { describe, expect, it, vi } from 'vitest';
import { Children, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SectionNavigation,
  journeySections,
  worshipSections,
} from '../src/design/section-navigation';

describe('shared section navigation', () => {
  it('preserves the worship and journey section identifiers and ordering', () => {
    expect(worshipSections.map(({ id }) => id)).toEqual(['prayer', 'adhkar', 'dua']);
    expect(journeySections.map(({ id }) => id)).toEqual([
      'programs',
      'habits',
      'charity',
      'plan',
      'journal',
      'stats',
    ]);
  });

  it('renders a named group with exactly one active native button', () => {
    const onSection = vi.fn();
    const markup = renderToStaticMarkup(
      SectionNavigation({
        items: worshipSections,
        active: 'adhkar',
        onSection,
        label: 'أقسام العبادات',
      }),
    );
    expect(markup).toContain('class="rds-row"');
    expect(markup).toContain('aria-label="أقسام العبادات"');
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(markup.match(/aria-pressed="false"/g)).toHaveLength(2);
    expect(markup.match(/type="button"/g)).toHaveLength(3);
    expect(markup).toContain('data-variant="filled">الأذكار</button>');
    expect(onSection).not.toHaveBeenCalled();
  });

  it('preserves custom layout and emits the selected section identifier', () => {
    const onSection = vi.fn();
    const element = SectionNavigation({
      items: journeySections,
      active: 'programs',
      onSection,
      label: 'أقسام رحلتي',
      className: 'v4-section-nav',
    });
    const markup = renderToStaticMarkup(element);
    expect(markup).toContain('class="v4-section-nav"');
    const buttons = Children.toArray(element.props.children) as ReactElement<{
      onClick: () => void;
    }>[];
    for (const button of buttons) button.props.onClick();
    expect(onSection.mock.calls).toEqual(journeySections.map(({ id }) => [id]));
  });
});

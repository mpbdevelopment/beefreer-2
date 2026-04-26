/* BeeFreer - default starter template */
(function () {
  'use strict';
  const U = window.BFUtils;
  const F = window.BFFactory;
  const Blocks = window.BFBlocks;

  function defaultTemplate() {
    const doc = window.BFState.defaultDoc();

    // Header row (logo + nav)
    const header = F.makeRow([100]);
    header.padding = U.paddingObj(20, 20, 20, 20);
    header.contentBackgroundColor = '#ffffff';
    header.columns[0].blocks.push(Object.assign(Blocks.get('image').defaults(), {
      src: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="60" viewBox="0 0 220 60"><rect width="220" height="60" rx="8" fill="#ffb400"/><text x="110" y="38" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="800" fill="#111827" text-anchor="middle">First Serve Tennis</text></svg>'),
      alt: 'First Serve Tennis',
      widthPct: 50,
      align: 'center',
      padding: U.paddingObj(0, 0, 8, 0)
    }));
    header.columns[0].blocks.push(Object.assign(Blocks.get('menu').defaults(), {
      items: [
        { label: 'Home', href: '#' },
        { label: 'Lessons', href: '#' },
        { label: 'Camps', href: '#' },
        { label: 'Shop', href: '#' }
      ],
      color: '#1f2937',
      fontWeight: '600',
      align: 'center',
      padding: U.paddingObj(0, 0, 0, 0)
    }));

    // Hero
    const hero = F.makeRow([100]);
    hero.contentBackgroundColor = '#111827';
    hero.padding = U.paddingObj(40, 20, 40, 20);
    hero.columns[0].blocks.push(Object.assign(Blocks.get('heading').defaults(), {
      level: 'h1',
      html: 'Welcome to BeeFreer',
      color: '#ffffff',
      align: 'center',
      fontSize: 36,
      padding: U.paddingObj(0, 0, 8, 0)
    }));
    hero.columns[0].blocks.push(Object.assign(Blocks.get('text').defaults(), {
      html: '<p>An in-house email template builder by <strong>First Serve Tennis</strong>. Drag, drop, design, and export.</p>',
      color: '#e5e7eb',
      align: 'center',
      padding: U.paddingObj(0, 16, 16, 16)
    }));
    hero.columns[0].blocks.push(Object.assign(Blocks.get('button').defaults(), {
      text: 'Get started',
      href: '#',
      bgColor: '#ffb400',
      color: '#111827',
      align: 'center',
      borderRadius: 8,
      padding: U.paddingObj(0, 0, 0, 0)
    }));

    // Two-column feature row
    const features = F.makeRow([50, 50]);
    features.padding = U.paddingObj(24, 16, 24, 16);
    features.columns[0].blocks.push(Object.assign(Blocks.get('image').defaults(), {
      src: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="280" height="180" viewBox="0 0 280 180"><rect width="280" height="180" rx="6" fill="#1d4ed8"/><text x="140" y="100" font-family="Arial" font-size="20" fill="#fff" font-weight="700" text-anchor="middle">Feature one</text></svg>'),
      widthPct: 100, align: 'center', padding: U.paddingObj(0, 0, 0, 0)
    }));
    features.columns[1].blocks.push(Object.assign(Blocks.get('heading').defaults(), {
      level: 'h3', html: 'Powerful templating',
      fontSize: 22, padding: U.paddingObj(0, 0, 6, 0)
    }));
    features.columns[1].blocks.push(Object.assign(Blocks.get('text').defaults(), {
      html: '<p>Build campaigns in minutes with a drag-and-drop interface that exports email-safe HTML.</p>',
      padding: U.paddingObj(0, 0, 8, 0)
    }));
    features.columns[1].blocks.push(Object.assign(Blocks.get('button').defaults(), {
      text: 'Learn more', bgColor: '#1d4ed8', color: '#fff', align: 'left',
      borderRadius: 6, padding: U.paddingObj(0, 0, 0, 0)
    }));

    // Divider
    const divider = F.makeRow([100]);
    divider.padding = U.paddingObj(0, 32, 0, 32);
    divider.columns[0].blocks.push(Object.assign(Blocks.get('divider').defaults(), {
      color: '#e5e7eb', thickness: 1, padding: U.paddingObj(8, 0, 8, 0)
    }));

    // Footer
    const footer = F.makeRow([100]);
    footer.padding = U.paddingObj(16, 16, 24, 16);
    footer.columns[0].blocks.push(Object.assign(Blocks.get('social').defaults(), {
      items: [
        { icon: 'facebook', href: 'https://facebook.com' },
        { icon: 'instagram', href: 'https://instagram.com' },
        { icon: 'youtube', href: 'https://youtube.com' }
      ],
      align: 'center', padding: U.paddingObj(0, 0, 8, 0)
    }));
    footer.columns[0].blocks.push(Object.assign(Blocks.get('text').defaults(), {
      html: '<p style="text-align:center;">© First Serve Tennis · <a href="#">Unsubscribe</a> · <a href="#">View in browser</a></p>',
      color: '#6b7280', fontSize: 12, padding: U.paddingObj(0, 0, 0, 0)
    }));

    doc.rows = [header, hero, features, divider, footer];
    doc.settings.previewText = 'Try our new in-house template builder.';
    return doc;
  }

  window.BFTemplates = { defaultTemplate };
})();

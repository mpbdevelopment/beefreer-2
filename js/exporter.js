/* BeeFreer - email-safe HTML exporter (table-based for broad client compat) */
(function () {
  'use strict';
  const U = window.BFUtils;
  const Blocks = window.BFBlocks;

  function exportHtml(doc) {
    const s = doc.settings;
    const previewText = s.previewText ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:transparent;">${U.escapeHtml(s.previewText)}</div>` : '';
    const rowsHtml = doc.rows.map(r => renderRow(r, s)).join('\n');
    const lh = s.defaultLineHeight || 1.5;
    const html = `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${U.escapeHtml(s.subject || 'Email')}</title>
<!--[if mso]>
<style type="text/css">
table { border-collapse: collapse; }
</style>
<xml>
<o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings>
</xml>
<![endif]-->
<style>
  html,body { margin:0 !important; padding:0 !important; height:100% !important; width:100% !important; }
  *,*::before,*::after { box-sizing: border-box; }
  body { -webkit-font-smoothing:antialiased; -webkit-text-size-adjust:none; -ms-text-size-adjust:none; }
  table,td { mso-table-lspace:0pt !important; mso-table-rspace:0pt !important; }
  table { border-spacing:0 !important; border-collapse:collapse !important; }
  img { -ms-interpolation-mode:bicubic; border:0; height:auto; line-height:100%; outline:none; text-decoration:none; }
  a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
  .ExternalClass { width:100%; }
  .ExternalClass,.ExternalClass p,.ExternalClass span,.ExternalClass font,.ExternalClass td,.ExternalClass div { line-height:100%; }
  a { color: ${s.defaultLinkColor || '#1a73e8'}; }
  @media screen and (max-width: 620px) {
    .bf-container { width: 100% !important; max-width: 100% !important; }
    .bf-stack { display: block !important; width: 100% !important; max-width: 100% !important; }
    .bf-stack-row { display: block !important; width: 100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${s.backgroundColor};font-family:${s.defaultFontFamily};color:${s.defaultTextColor};font-size:${s.defaultFontSize || 14}px;line-height:${lh};">
${previewText}
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="${s.backgroundColor}" style="background-color:${s.backgroundColor};">
  <tr><td align="center" style="padding:0;">
    <!--[if mso]>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="${s.contentWidth || 600}" align="center" style="width:${s.contentWidth || 600}px;"><tr><td>
    <![endif]-->
    <table role="presentation" class="bf-container" border="0" cellpadding="0" cellspacing="0" width="${s.contentWidth || 600}" align="center" style="width:100%;max-width:${s.contentWidth || 600}px;background-color:${s.contentBackgroundColor};">
      ${rowsHtml}
    </table>
    <!--[if mso]>
    </td></tr></table>
    <![endif]-->
  </td></tr>
</table>
</body>
</html>`;
    return html;
  }

  function renderRow(row, settings) {
    const outerBg = row.backgroundColor && row.backgroundColor !== 'transparent' ? row.backgroundColor : '';
    const innerBg = row.contentBackgroundColor && row.contentBackgroundColor !== 'transparent' ? row.contentBackgroundColor : '';
    const p = row.padding || { top: 0, right: 0, bottom: 0, left: 0 };
    const padStyle = `padding:${p.top}px ${p.right}px ${p.bottom}px ${p.left}px;`;
    const stack = row.stackOnMobile !== false;
    const cols = row.columns;
    const gap = row.columnGap || 0;
    const colsHtml = cols.map((c, i) => renderColumn(c, { stack, isFirst: i === 0, isLast: i === cols.length - 1, gap })).join('');

    return `<tr><td align="center" ${outerBg ? `bgcolor="${outerBg}" style="background-color:${outerBg};"` : ''}>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" ${innerBg ? `bgcolor="${innerBg}" style="background-color:${innerBg};"` : ''}>
      <tr><td style="${padStyle}${innerBg ? `background-color:${innerBg};` : ''}">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" ${stack ? 'class="bf-stack-row"' : ''} style="border-collapse:collapse;width:100%;">
          <tr>${colsHtml}</tr>
        </table>
      </td></tr>
    </table>
  </td></tr>`;
  }

  function renderColumn(col, { stack, isFirst, isLast, gap }) {
    const colBg = col.backgroundColor && col.backgroundColor !== 'transparent' ? col.backgroundColor : '';
    const p = col.padding || { top: 0, right: 0, bottom: 0, left: 0 };
    const valign = col.verticalAlign || 'top';
    const widthPct = col.width;
    const blocksHtml = col.blocks.map(b => Blocks.renderEmail(b)).join('\n');
    const gapStyle = (gap && !isLast) ? `padding-right:${gap}px;` : '';
    return `<td class="${stack ? 'bf-stack' : ''}" valign="${valign}" width="${widthPct}%" style="vertical-align:${valign};width:${widthPct}%;${colBg ? `background-color:${colBg};` : ''}${gapStyle}padding:${p.top}px ${p.right}px ${p.bottom}px ${p.left}px;">
      ${blocksHtml || '&nbsp;'}
    </td>`;
  }

  window.BFExporter = { exportHtml };
})();

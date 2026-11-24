import qrcode from './vendor/qrcode-generator.mjs';

export function purchaseLink(base, albumId = null) {
  const url = new URL('./interaction.html', base);
  url.hash = `membership?purchase=${encodeURIComponent(albumId || 'membership')}`;
  return url.href;
}

export function purchaseQR(url) {
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  return code.createSvgTag({ cellSize: 2, margin: 8, scalable: true, alt: '家长端会员购买入口二维码' });
}

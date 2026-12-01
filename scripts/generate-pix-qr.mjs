import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

function tlv(id, value) {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildPixBrCode({ key, recipient, city, txid = '***' }) {
  const mai = tlv('00', 'br.gov.bcb.pix') + tlv('01', key);
  const body =
    tlv('00', '01') +
    tlv('26', mai) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('58', 'BR') +
    tlv('59', recipient.slice(0, 25)) +
    tlv('60', city.slice(0, 15)) +
    tlv('62', tlv('05', txid)) +
    '6304';
  return body + crc16ccitt(body);
}

const key = 'pix@romei.ro';
const recipient = 'Elefante Control';
const city = 'SAO PAULO';
const brCode = buildPixBrCode({ key, recipient, city });

const svg = await QRCode.toString(brCode, {
  type: 'svg',
  margin: 2,
  color: {
    dark: '#1c1c1b',
    light: '#efeee9',
  },
});

const websiteQrPath = path.join(rootDir, 'website', 'assets', 'pix-qr.svg');
const appQrPath = path.join(rootDir, 'src', 'assets', 'pix-qr.svg');
const payloadPath = path.join(rootDir, 'src', 'assets', 'pix-payload.json');

fs.writeFileSync(websiteQrPath, svg, 'utf8');
fs.writeFileSync(appQrPath, svg, 'utf8');
fs.writeFileSync(
  payloadPath,
  JSON.stringify({ key, recipient, city, brCode }, null, 2),
  'utf8'
);

console.log('Pix BR Code gerado:', brCode);
console.log('Arquivos salvos:', websiteQrPath, appQrPath, payloadPath);

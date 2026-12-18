const CODE = /\b([A-Z0-9]{10})\s+Confirmed/i;
const AMT = 'Ksh\\s?([\\d,]+\\.\\d{2})';
const WHEN = 'on\\s+(\\d{1,2}/\\d{1,2}/\\d{2})\\s+at\\s+(\\d{1,2}:\\d{2}\\s?[AP]M)';
const PHONE = '(?:\\+?254|0)[\\d*Xx]{6,10}';
const FORMATS = [
  // personal: received Ksh from NAME PHONE on DATE
  new RegExp(`received\\s+${AMT}\\s+from\\s+(?<name>.+?)(?:\\s+(?<phone>${PHONE}))?\\s+${WHEN}`, 'i'),
  // till: on DATE Ksh received from PHONE NAME
  new RegExp(`${WHEN}\\.?\\s*${AMT}\\s+received from\\s+(?<phone>${PHONE})?\\s*(?<name>.+?)\\.\\s`, 'i'),
];
function parse(sms) {
  const text = sms.replace(/\s+/g, ' ').trim() + ' ';
  const code = text.match(CODE)?.[1].toUpperCase();
  for (const [i, re] of FORMATS.entries()) {
    const m = text.match(re);
    if (!code || !m) continue;
    const [amount, date, time] = i === 0 ? [m[1], m[4], m[5]] : [m[3], m[1], m[2]];
    const [d, mo, y] = date.split('/').map(n => n.padStart(2, '0'));
    return { code, date: `20${y}-${mo}-${d}`, time, amount: Number(amount.replace(/,/g, '')),
             name: m.groups.name.trim(), phone: m.groups.phone || '' };
  }
  return null;
}
module.exports = { parse };

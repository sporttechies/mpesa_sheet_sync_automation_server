const assert = require('assert'); const { parse } = require("../src/services/parser.service");
const a = parse('TLH7AB12CD Confirmed.You have received Ksh1,250.00 from JANE DOE 0712***678 on 17/12/26 at 3:45 PM  New M-PESA balance is Ksh5,000.00.');
assert.deepStrictEqual([a.code,a.date,a.amount,a.name,a.phone], ['TLH7AB12CD','2026-12-17',1250,'JANE DOE','0712***678']);
const b = parse('TLH7AB12CE Confirmed. on 1/12/26 at 9:05 AM Ksh500.00 received from 254712345678 JOHN DOE. New Account balance is Ksh900.00.');
assert.deepStrictEqual([b.date,b.amount,b.name,b.phone], ['2026-12-01',500,'JOHN DOE','254712345678']);
assert.strictEqual(parse('TLH7AB12CF Confirmed. Ksh100.00 sent to X'), null);
console.log('parser tests passed');

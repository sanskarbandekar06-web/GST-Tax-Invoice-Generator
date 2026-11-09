const invoiceCalc = require('../js/calculations.js');
const numberToWords = require('../js/numberToWords.js');

console.log('=== Running Extended Logic & Edge-Case Tests ===\n');

let allPassed = true;
function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
  } else {
    console.error(`❌ FAIL: ${message}`);
    allPassed = false;
  }
}

// 1. Multiple items test with different HSNs
const multiItemData = {
  taxType: 'intra',
  taxRate: 18.0, // 9% CGST + 9% SGST
  autoRoundOff: true,
  items: [
    { description: 'Item A', hsn: '1001', qty: 10, rate: 100, unit: 'PCS' }, // 1000
    { description: 'Item B', hsn: '1001', qty: 5, rate: 200, unit: 'PCS' },  // 1000
    { description: 'Item C', hsn: '2002', qty: 2.5, rate: 400, unit: 'KGS' } // 1000
  ]
};

const multiRes = invoiceCalc.calculateInvoice(multiItemData);
assert(multiRes.totalTaxableValue === 3000, `Multi items taxable value: ${multiRes.totalTaxableValue} === 3000`);
assert(multiRes.cgstAmount === 270, `CGST 9% on 3000: ${multiRes.cgstAmount} === 270`);
assert(multiRes.sgstAmount === 270, `SGST 9% on 3000: ${multiRes.sgstAmount} === 270`);
assert(multiRes.totalTaxAmount === 540, `Total tax: ${multiRes.totalTaxAmount} === 540`);
assert(multiRes.finalTotal === 3540, `Final total: ${multiRes.finalTotal} === 3540`);
assert(multiRes.hsnSummary.length === 2, `Grouped into 2 HSN categories: ${multiRes.hsnSummary.length} === 2`);
assert(multiRes.hsnSummary[0].taxableValue === 2000, `HSN 1001 taxable value is 2000`);
assert(multiRes.hsnSummary[1].taxableValue === 1000, `HSN 2002 taxable value is 1000`);

// 2. Inter-State (IGST) test
const igstData = {
  taxType: 'inter',
  taxRate: 12.0,
  autoRoundOff: true,
  items: [
    { description: 'Steel Rods', hsn: '7214', qty: 100, rate: 65.50, unit: 'KGS' } // 6550
  ]
};

const igstRes = invoiceCalc.calculateInvoice(igstData);
assert(igstRes.taxType === 'inter', `Tax type is inter`);
assert(igstRes.totalTaxableValue === 6550, `Taxable value: ${igstRes.totalTaxableValue} === 6550`);
assert(igstRes.igstAmount === 786, `IGST 12% on 6550: ${igstRes.igstAmount} === 786`);
assert(igstRes.cgstAmount === 0, `CGST is 0 for IGST`);
assert(igstRes.sgstAmount === 0, `SGST is 0 for IGST`);
assert(igstRes.finalTotal === 7336, `Final Total: ${igstRes.finalTotal} === 7336`);

// 3. Round-off tests (both positive and negative)
// Case A: 100.30 -> Round off should be -0.30 -> Final total 100
const roundDownData = {
  taxType: 'intra',
  taxRate: 0,
  autoRoundOff: true,
  items: [{ description: 'Test Item', hsn: '', qty: 1, rate: 100.30, unit: 'PCS' }]
};
const roundDownRes = invoiceCalc.calculateInvoice(roundDownData);
assert(roundDownRes.finalTotal === 100, `Round down to 100 (got ${roundDownRes.finalTotal})`);
assert(roundDownRes.roundOff === -0.30, `Round off is -0.30 (got ${roundDownRes.roundOff})`);

// Case B: 100.75 -> Round off should be +0.25 -> Final total 101
const roundUpData = {
  taxType: 'intra',
  taxRate: 0,
  autoRoundOff: true,
  items: [{ description: 'Test Item', hsn: '', qty: 1, rate: 100.75, unit: 'PCS' }]
};
const roundUpRes = invoiceCalc.calculateInvoice(roundUpData);
assert(roundUpRes.finalTotal === 101, `Round up to 101 (got ${roundUpRes.finalTotal})`);
assert(roundUpRes.roundOff === 0.25, `Round off is +0.25 (got ${roundUpRes.roundOff})`);

// 4. Number to Words test edge cases
assert(numberToWords.amountToWords(100) === 'INR One Hundred Only', `100 in words`);
assert(numberToWords.amountToWords(1000) === 'INR One Thousand Only', `1000 in words`);
assert(numberToWords.amountToWords(100000) === 'INR One Lakh Only', `1 Lakh in words`);
assert(numberToWords.amountToWords(10000000) === 'INR One Crore Only', `1 Crore in words`);
assert(numberToWords.amountToWords(0.50) === 'INR Fifty paise Only', `0.50 in words`);
assert(numberToWords.amountToWords(95800.00) === 'INR Ninety Five Thousand Eight Hundred Only', `95800.00 reference check`);
assert(numberToWords.amountToWords(4561.88) === 'INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only', `4561.88 reference check`);

console.log('\n=======================================');
if (allPassed) {
  console.log('🎉 ALL EXTENDED TESTS PASSED!');
} else {
  console.error('❌ SOME EXTENDED TESTS FAILED!');
  process.exit(1);
}


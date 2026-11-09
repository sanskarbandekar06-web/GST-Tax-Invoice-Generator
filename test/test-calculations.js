const invoiceCalc = require('../js/calculations.js');
const numberToWords = require('../js/numberToWords.js');

console.log('=== Running Verification Tests ===\n');

// Test 1: Reference invoice data
const refData = {
  taxType: 'intra',
  taxRate: 5.0,
  autoRoundOff: true,
  items: [
    {
      description: 'Wash Sand (CBM)',
      hsn: '251710',
      qty: 15.0,
      unit: 'CBM',
      rate: 1896.35,
      per: 'CBM'
    },
    {
      description: 'Metal 20mm (CBM)',
      hsn: '251710',
      qty: 44.0,
      unit: 'CBM',
      rate: 1427.10,
      per: 'CBM'
    }
  ]
};

const result = invoiceCalc.calculateInvoice(refData);

console.log('Item 1 Amount:', result.items[0].formattedAmount, '(Expected: 28,445.25)');
console.log('Item 2 Amount:', result.items[1].formattedAmount, '(Expected: 62,792.40)');
console.log('Total Taxable Value:', result.formattedTaxableValue, '(Expected: 91,237.65)');
console.log('CGST Amount (2.5%):', result.formattedCgstAmount, '(Expected: 2,280.94)');
console.log('SGST Amount (2.5%):', result.formattedSgstAmount, '(Expected: 2,280.94)');
console.log('Total Tax Amount:', result.formattedTotalTaxAmount, '(Expected: 4,561.88)');
console.log('Round Off:', result.formattedRoundOff, '(Expected: 0.47)');
console.log('Final Total:', result.formattedFinalTotalWithSymbol, '(Expected: ₹ 95,800.00)');
console.log('Total Quantity:', result.formattedTotalQuantity, '(Expected: 59.0000 CBM)');

const totalWords = numberToWords.amountToWords(result.finalTotal);
console.log('Total in Words:', totalWords);
console.log('Expected:       INR Ninety Five Thousand Eight Hundred Only');

const taxWords = numberToWords.amountToWords(result.totalTaxAmount);
console.log('Tax in Words:  ', taxWords);
console.log('Expected:       INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only');

// Assertions
let allPassed = true;
function assertEqual(actual, expected, desc) {
  if (actual === expected) {
    console.log(`✅ PASS: ${desc}`);
  } else {
    console.error(`❌ FAIL: ${desc} -> got "${actual}", expected "${expected}"`);
    allPassed = false;
  }
}

assertEqual(result.items[0].formattedAmount, '28,445.25', 'Item 1 Amount');
assertEqual(result.items[1].formattedAmount, '62,792.40', 'Item 2 Amount');
assertEqual(result.formattedTaxableValue, '91,237.65', 'Taxable Value');
assertEqual(result.formattedCgstAmount, '2,280.94', 'CGST Amount');
assertEqual(result.formattedSgstAmount, '2,280.94', 'SGST Amount');
assertEqual(result.formattedTotalTaxAmount, '4,561.88', 'Total Tax');
assertEqual(result.formattedRoundOff, '0.47', 'Round Off');
assertEqual(result.formattedFinalTotal, '95,800.00', 'Final Total');
assertEqual(result.formattedTotalQuantity, '59.0000 CBM', 'Quantity');
assertEqual(totalWords, 'INR Ninety Five Thousand Eight Hundred Only', 'Total in Words');
assertEqual(taxWords, 'INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only', 'Tax in Words');

// Test 2: Crores and Lakhs in Words
const croreWords = numberToWords.amountToWords(12543210.50);
console.log('\nTesting Large Value (1,25,43,210.50):', croreWords);
assertEqual(croreWords, 'INR One Crore Twenty Five Lakh Forty Three Thousand Two Hundred Ten and Fifty paise Only', 'Crores conversion');

// Test 3: Zero value
const zeroWords = numberToWords.amountToWords(0);
assertEqual(zeroWords, 'INR Zero Only', 'Zero amount');

if (allPassed) {
  console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY!');
} else {
  console.error('\n⚠️ SOME TESTS FAILED!');
  process.exit(1);
}


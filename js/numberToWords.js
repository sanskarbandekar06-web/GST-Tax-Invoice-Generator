/**
 * Converts numeric currency amount into Indian English Words
 * e.g., 95800.00 -> "INR Ninety Five Thousand Eight Hundred Only"
 *       4561.88  -> "INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only"
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.numberToWordsIndian = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];

  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  function convertTwoDigits(n) {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    return tens[t] + (u ? ' ' + ones[u] : '');
  }

  function convertThreeDigits(n) {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    let res = '';
    if (h > 0) {
      res += ones[h] + ' Hundred';
    }
    if (rest > 0) {
      res += (res ? ' ' : '') + convertTwoDigits(rest);
    }
    return res;
  }

  function convertInteger(num) {
    if (num === 0) return 'Zero';

    // Indian numbering:
    // Crores (>= 1,00,00,000)
    // Lakhs (>= 1,00,000)
    // Thousands (>= 1,000)
    // Hundreds & below (0 - 999)

    let words = [];

    const crores = Math.floor(num / 10000000);
    num %= 10000000;

    const lakhs = Math.floor(num / 100000);
    num %= 100000;

    const thousands = Math.floor(num / 1000);
    num %= 1000;

    const remainder = num;

    if (crores > 0) {
      // Crores can itself be hundreds or thousands of crores
      words.push(convertInteger(crores) + ' Crore');
    }

    if (lakhs > 0) {
      words.push(convertTwoDigits(lakhs) + ' Lakh');
    }

    if (thousands > 0) {
      words.push(convertTwoDigits(thousands) + ' Thousand');
    }

    if (remainder > 0) {
      words.push(convertThreeDigits(remainder));
    }

    return words.join(' ').trim();
  }

  function amountToWords(amount, currencyPrefix = 'INR') {
    if (amount === null || amount === undefined || isNaN(amount)) {
      return '';
    }

    const num = Math.abs(Number(amount));
    const rounded = Math.round(num * 100) / 100;

    const intPart = Math.floor(rounded);
    const decPart = Math.round((rounded - intPart) * 100);

    const intWords = convertInteger(intPart);
    const decWords = decPart > 0 ? convertTwoDigits(decPart) : '';

    let result = '';
    if (currencyPrefix) {
      result += currencyPrefix + ' ';
    }

    if (intPart === 0 && decPart === 0) {
      return (currencyPrefix ? currencyPrefix + ' ' : '') + 'Zero Only';
    }

    if (intPart > 0) {
      result += intWords;
    }

    if (decPart > 0) {
      if (intPart > 0) {
        result += ' and ' + decWords + ' paise Only';
      } else {
        result += decWords + ' paise Only';
      }
    } else {
      result += ' Only';
    }

    return result.replace(/\s+/g, ' ').trim();
  }

  return {
    convertInteger,
    convertTwoDigits,
    amountToWords
  };
});


/**
 * GST Invoice Calculations and Formatting Engine
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.invoiceCalc = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  /**
   * Round to specified decimals (default 2)
   */
  function round2(val) {
    if (isNaN(val) || val === null || val === undefined) return 0;
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  }

  /**
   * Format a number into standard Indian comma-separated notation
   * e.g., 91237.65 -> "91,237.65", 1234567.89 -> "12,34,567.89"
   */
  function formatCurrency(val, decimals = 2, showSymbol = false) {
    if (val === null || val === undefined || isNaN(val)) {
      return (showSymbol ? '₹ ' : '') + '0.00';
    }
    const num = Number(val);
    const isNegative = num < 0;
    const absNum = Math.abs(num);

    let formatted = '';
    try {
      formatted = absNum.toLocaleString('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    } catch (e) {
      // Fallback formatting for older environments
      const parts = absNum.toFixed(decimals).split('.');
      let integer = parts[0];
      const decimal = parts[1] ? '.' + parts[1] : '';
      const lastThree = integer.substring(integer.length - 3);
      const otherNumbers = integer.substring(0, integer.length - 3);
      if (otherNumbers !== '') {
        formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree + decimal;
      } else {
        formatted = lastThree + decimal;
      }
    }

    const sign = isNegative ? '-' : '';
    const prefix = showSymbol ? '₹ ' : '';
    return prefix + sign + formatted;
  }

  /**
   * Format quantity with specific decimal places (e.g. 4 decimals like 15.0000 or 59.0000)
   */
  function formatQuantity(val, decimals = 4) {
    if (val === null || val === undefined || isNaN(val)) return '0.0000';
    const num = Number(val);
    return num.toFixed(decimals);
  }

  /**
   * Calculate row amount
   */
  function calculateItemAmount(qty, rate) {
    const q = parseFloat(qty) || 0;
    const r = parseFloat(rate) || 0;
    return round2(q * r);
  }

  /**
   * Calculate complete invoice figures
   * @param {Object} options
   *   - items: Array of { description, hsn, qty, unit, rate, per, amount }
   *   - taxType: 'intra' (CGST+SGST) or 'inter' (IGST)
   *   - taxRate: total GST percentage (e.g., 5 for 2.5% + 2.5%)
   *   - enableRoundOff: boolean
   *   - manualRoundOff: optional manual override
   */
  function calculateInvoice(data) {
    const items = data.items || [];
    const taxType = data.taxType || 'intra';
    const totalGSTRate = (data.taxRate !== undefined && data.taxRate !== null && !isNaN(data.taxRate))
      ? parseFloat(data.taxRate)
      : 5.0;
    const autoRoundOff = data.autoRoundOff !== false;

    let totalQuantity = 0;
    let unitsSet = new Set();
    let totalTaxableValue = 0;

    // Process items & compute amounts
    const processedItems = items.map((item, index) => {
      const qty = parseFloat(item.qty) || 0;
      const rate = parseFloat(item.rate) || 0;
      const amount = calculateItemAmount(qty, rate);
      const unit = (item.unit || item.per || '').trim();

      totalQuantity += qty;
      if (unit) unitsSet.add(unit);
      totalTaxableValue += amount;

      return {
        slNo: index + 1,
        description: item.description || '',
        hsn: item.hsn || '',
        qty: qty,
        unit: unit,
        rate: rate,
        per: item.per || unit,
        amount: amount,
        formattedQty: formatQuantity(qty, 4),
        formattedRate: formatCurrency(rate, 2),
        formattedAmount: formatCurrency(amount, 2)
      };
    });

    totalTaxableValue = round2(totalTaxableValue);

    // Common primary unit
    const primaryUnit = unitsSet.size === 1 ? Array.from(unitsSet)[0] : (unitsSet.size > 1 ? '' : '');

    // Taxes
    let cgstRate = 0;
    let cgstAmount = 0;
    let sgstRate = 0;
    let sgstAmount = 0;
    let igstRate = 0;
    let igstAmount = 0;
    let totalTaxAmount = 0;

    if (taxType === 'intra') {
      cgstRate = round2(totalGSTRate / 2);
      sgstRate = round2(totalGSTRate / 2);
      cgstAmount = round2(totalTaxableValue * (cgstRate / 100));
      sgstAmount = round2(totalTaxableValue * (sgstRate / 100));
      totalTaxAmount = round2(cgstAmount + sgstAmount);
    } else {
      igstRate = round2(totalGSTRate);
      igstAmount = round2(totalTaxableValue * (igstRate / 100));
      totalTaxAmount = igstAmount;
    }

    // Subtotal including tax
    const grossTotal = round2(totalTaxableValue + totalTaxAmount);

    // Round off
    let roundOff = 0;
    let finalTotal = grossTotal;

    if (autoRoundOff) {
      const rounded = Math.round(grossTotal);
      roundOff = round2(rounded - grossTotal);
      finalTotal = rounded;
    } else if (data.manualRoundOff !== undefined && data.manualRoundOff !== null) {
      roundOff = round2(parseFloat(data.manualRoundOff) || 0);
      finalTotal = round2(grossTotal + roundOff);
    }

    // Group items by HSN for the tax summary table
    const hsnGroups = {};
    processedItems.forEach(item => {
      const hsnKey = item.hsn || 'OTHERS';
      if (!hsnGroups[hsnKey]) {
        hsnGroups[hsnKey] = {
          hsn: item.hsn,
          taxableValue: 0
        };
      }
      hsnGroups[hsnKey].taxableValue += item.amount;
    });

    const hsnSummary = Object.keys(hsnGroups).map(key => {
      const group = hsnGroups[key];
      const taxable = round2(group.taxableValue);
      let groupCgstAmount = 0;
      let groupSgstAmount = 0;
      let groupIgstAmount = 0;
      let groupTotalTax = 0;

      if (taxType === 'intra') {
        groupCgstAmount = round2(taxable * (cgstRate / 100));
        groupSgstAmount = round2(taxable * (sgstRate / 100));
        groupTotalTax = round2(groupCgstAmount + groupSgstAmount);
      } else {
        groupIgstAmount = round2(taxable * (igstRate / 100));
        groupTotalTax = groupIgstAmount;
      }

      return {
        hsn: group.hsn,
        taxableValue: taxable,
        formattedTaxableValue: formatCurrency(taxable, 2),
        cgstRate: cgstRate.toFixed(2) + '%',
        cgstAmount: groupCgstAmount,
        formattedCgstAmount: formatCurrency(groupCgstAmount, 2),
        sgstRate: sgstRate.toFixed(2) + '%',
        sgstAmount: groupSgstAmount,
        formattedSgstAmount: formatCurrency(groupSgstAmount, 2),
        igstRate: igstRate.toFixed(2) + '%',
        igstAmount: groupIgstAmount,
        formattedIgstAmount: formatCurrency(groupIgstAmount, 2),
        totalTax: groupTotalTax,
        formattedTotalTax: formatCurrency(groupTotalTax, 2)
      };
    });

    return {
      taxType,
      totalGSTRate,
      items: processedItems,
      totalQuantity,
      primaryUnit,
      formattedTotalQuantity: formatQuantity(totalQuantity, 4) + (primaryUnit ? ' ' + primaryUnit : ''),
      totalTaxableValue,
      formattedTaxableValue: formatCurrency(totalTaxableValue, 2),
      cgstRate,
      cgstAmount,
      formattedCgstAmount: formatCurrency(cgstAmount, 2),
      sgstRate,
      sgstAmount,
      formattedSgstAmount: formatCurrency(sgstAmount, 2),
      igstRate,
      igstAmount,
      formattedIgstAmount: formatCurrency(igstAmount, 2),
      totalTaxAmount,
      formattedTotalTaxAmount: formatCurrency(totalTaxAmount, 2),
      grossTotal,
      roundOff,
      formattedRoundOff: (roundOff >= 0 ? '' : '') + formatCurrency(roundOff, 2),
      finalTotal,
      formattedFinalTotal: formatCurrency(finalTotal, 2),
      formattedFinalTotalWithSymbol: formatCurrency(finalTotal, 2, true),
      hsnSummary
    };
  }

  return {
    round2,
    formatCurrency,
    formatQuantity,
    calculateItemAmount,
    calculateInvoice
  };
});

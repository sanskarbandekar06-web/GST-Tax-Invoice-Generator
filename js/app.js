/**
 * Main Application Controller for GST Tax Invoice Generator
 * Clean, production-ready invoice generator without demo data
 */

document.addEventListener('DOMContentLoaded', () => {

  // Global State
  const state = {
    activeTab: 'form',
    zoomLevel: 1.0,
    items: [],
    taxType: 'intra',
    taxRate: 5.0,
    autoRoundOff: true,
    manualRoundOff: 0
  };

  // DOM Elements - Navigation & Views
  const tabFormBtn = document.getElementById('tab-form-btn');
  const tabPreviewBtn = document.getElementById('tab-preview-btn');
  const viewForm = document.getElementById('view-form');
  const viewPreview = document.getElementById('view-preview');

  // DOM Elements - Form Controls
  const invoiceForm = document.getElementById('invoice-form');
  const btnSaveSeller = document.getElementById('btn-save-seller');
  const btnResetForm = document.getElementById('btn-reset-form');
  const btnAddItem = document.getElementById('btn-add-item');
  const btnAddItemBottom = document.getElementById('btn-add-item-bottom');
  const itemsTbody = document.getElementById('items-tbody');
  const itemCountBadge = document.getElementById('item-count-badge');
  const chkSameAsConsignee = document.getElementById('chk-same-as-consignee');

  // Tax Controls
  const taxTypeSelect = document.getElementById('tax-type');
  const taxRatePreset = document.getElementById('tax-rate-preset');
  const customRateWrapper = document.getElementById('custom-rate-wrapper');
  const customTaxRateInput = document.getElementById('custom-tax-rate');
  const chkAutoRoundoff = document.getElementById('chk-auto-roundoff');

  // Summary Elements in Form
  const summaryTaxableVal = document.getElementById('summary-taxable-val');
  const summaryCgstRow = document.getElementById('summary-cgst-row');
  const summaryCgstLabel = document.getElementById('summary-cgst-label');
  const summaryCgstVal = document.getElementById('summary-cgst-val');
  const summarySgstRow = document.getElementById('summary-sgst-row');
  const summarySgstLabel = document.getElementById('summary-sgst-label');
  const summarySgstVal = document.getElementById('summary-sgst-val');
  const summaryIgstRow = document.getElementById('summary-igst-row');
  const summaryIgstLabel = document.getElementById('summary-igst-label');
  const summaryIgstVal = document.getElementById('summary-igst-val');
  const summaryRoundoffVal = document.getElementById('summary-roundoff-val');
  const summaryFinalTotal = document.getElementById('summary-final-total');
  const wordsPreviewTotal = document.getElementById('words-preview-total');
  const wordsPreviewTax = document.getElementById('words-preview-tax');

  // Preview Toolbar Controls
  const btnBackToForm = document.getElementById('btn-back-to-form');
  const btnPrintInvoice = document.getElementById('btn-print-invoice');
  const btnDownloadPdf = document.getElementById('btn-download-pdf');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomFit = document.getElementById('btn-zoom-fit');
  const zoomLabel = document.getElementById('zoom-label');
  const invoiceSheet = document.getElementById('invoice-sheet');
  const invoiceWrapper = document.getElementById('invoice-wrapper');

  // Toast Container
  const toastContainer = document.getElementById('toast-container');

  /**
   * Show Toast Notification
   */
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  /**
   * Format date into Tally style "4-Aug-26"
   */
  function formatTallyDate(dateString) {
    if (!dateString) return '';
    try {
      const parts = dateString.split('-');
      if (parts.length === 3) {
        const year = parts[0];
        const monthIndex = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const shortYear = year.slice(-2);
        return `${day}-${months[monthIndex]}-${shortYear}`;
      }
    } catch (e) {
      console.warn('Date parsing error', e);
    }
    return dateString;
  }

  /**
   * Switch between Entry Form and Invoice Preview views
   */
  function switchView(target) {
    state.activeTab = target;
    if (target === 'preview') {
      renderInvoicePreview();
      viewForm.classList.add('hidden');
      viewPreview.classList.remove('hidden');
      tabFormBtn.classList.remove('active');
      tabPreviewBtn.classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Automatically adjust zoom if screen is small
      if (window.innerWidth < 900) {
        setFitZoom();
      }
    } else {
      viewForm.classList.remove('hidden');
      viewPreview.classList.add('hidden');
      tabFormBtn.classList.add('active');
      tabPreviewBtn.classList.remove('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /**
   * Basic validation before generating invoice
   */
  function validateForm() {
    const sellerName = document.getElementById('seller-name').value.trim();
    const consigneeName = document.getElementById('consignee-name').value.trim();
    const buyerName = document.getElementById('buyer-name').value.trim();
    const invoiceNo = document.getElementById('invoice-no').value.trim();
    const invoiceDate = document.getElementById('invoice-date').value.trim();

    if (!sellerName) {
      showToast('Please enter the Seller Company Name in Section 1', 'danger');
      document.getElementById('seller-name').focus();
      return false;
    }
    if (!consigneeName) {
      showToast('Please enter the Consignee Name in Section 2', 'danger');
      document.getElementById('consignee-name').focus();
      return false;
    }
    if (!buyerName) {
      showToast('Please enter the Buyer Name in Section 3', 'danger');
      document.getElementById('buyer-name').focus();
      return false;
    }
    if (!invoiceNo) {
      showToast('Please enter the Invoice Number in Section 4', 'danger');
      document.getElementById('invoice-no').focus();
      return false;
    }
    if (!invoiceDate) {
      showToast('Please select the Invoice Date in Section 4', 'danger');
      document.getElementById('invoice-date').focus();
      return false;
    }

    // Filter valid items
    const validItems = state.items.filter(it => it.description.trim() !== '');
    if (validItems.length === 0) {
      showToast('Please add at least one item with a description in Section 5', 'danger');
      return false;
    }

    return true;
  }

  /**
   * Render dynamic Item rows in the Entry Form
   */
  function renderFormItems() {
    itemsTbody.innerHTML = '';
    itemCountBadge.textContent = `${state.items.length} ${state.items.length === 1 ? 'Item' : 'Items'}`;

    state.items.forEach((item, index) => {
      const tr = document.createElement('tr');
      tr.dataset.id = item.id;

      const qtyDisplay = (item.qty !== '' && item.qty !== undefined && item.qty !== null) ? item.qty : '';
      const rateDisplay = (item.rate !== '' && item.rate !== undefined && item.rate !== null) ? item.rate : '';
      const q = parseFloat(item.qty) || 0;
      const r = parseFloat(item.rate) || 0;
      const rowAmt = (q * r).toFixed(2);

      tr.innerHTML = `
        <td class="item-sl">${index + 1}</td>
        <td>
          <input type="text" class="form-control item-desc-input" placeholder="e.g. Product / Service name" value="${escapeHtml(item.description)}" required>
        </td>
        <td>
          <input type="text" class="form-control item-hsn-input" placeholder="HSN/SAC" value="${escapeHtml(item.hsn)}">
        </td>
        <td>
          <input type="number" class="form-control item-qty-input" placeholder="Qty" value="${qtyDisplay}" step="any" min="0" required>
        </td>
        <td>
          <select class="form-control item-unit-select">
            <option value="PCS" ${item.unit === 'PCS' ? 'selected' : ''}>PCS</option>
            <option value="CBM" ${item.unit === 'CBM' ? 'selected' : ''}>CBM</option>
            <option value="TON" ${item.unit === 'TON' ? 'selected' : ''}>TON</option>
            <option value="KGS" ${item.unit === 'KGS' ? 'selected' : ''}>KGS</option>
            <option value="MTR" ${item.unit === 'MTR' ? 'selected' : ''}>MTR</option>
            <option value="BOX" ${item.unit === 'BOX' ? 'selected' : ''}>BOX</option>
            <option value="BAGS" ${item.unit === 'BAGS' ? 'selected' : ''}>BAGS</option>
            <option value="LTR" ${item.unit === 'LTR' ? 'selected' : ''}>LTR</option>
            <option value="SQM" ${item.unit === 'SQM' ? 'selected' : ''}>SQM</option>
            <option value="NOS" ${item.unit === 'NOS' ? 'selected' : ''}>NOS</option>
          </select>
        </td>
        <td>
          <input type="number" class="form-control item-rate-input" placeholder="Rate" value="${rateDisplay}" step="any" min="0" required>
        </td>
        <td>
          <input type="text" class="form-control item-per-input" placeholder="Per" value="${escapeHtml(item.per || item.unit)}">
        </td>
        <td class="item-amt-calc" id="row-amt-${item.id}">
          ₹ ${parseFloat(rowAmt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td style="text-align: center;">
          <button type="button" class="btn btn-danger btn-sm btn-remove-item" data-id="${item.id}" title="Remove this row" ${state.items.length === 1 ? 'disabled style="opacity:0.4;"' : ''}>
            🗑️
          </button>
        </td>
      `;

      // Attach row event listeners
      const descInput = tr.querySelector('.item-desc-input');
      const hsnInput = tr.querySelector('.item-hsn-input');
      const qtyInput = tr.querySelector('.item-qty-input');
      const unitSelect = tr.querySelector('.item-unit-select');
      const rateInput = tr.querySelector('.item-rate-input');
      const perInput = tr.querySelector('.item-per-input');
      const removeBtn = tr.querySelector('.btn-remove-item');

      descInput.addEventListener('input', (e) => {
        item.description = e.target.value;
        saveDraftDebounced();
      });

      hsnInput.addEventListener('input', (e) => {
        item.hsn = e.target.value;
        recalculateAndRender();
        saveDraftDebounced();
      });

      qtyInput.addEventListener('input', (e) => {
        item.qty = e.target.value === '' ? '' : parseFloat(e.target.value);
        updateRowAmount(item);
        recalculateAndRender();
        saveDraftDebounced();
      });

      unitSelect.addEventListener('change', (e) => {
        item.unit = e.target.value;
        item.per = e.target.value;
        perInput.value = e.target.value;
        recalculateAndRender();
        saveDraftDebounced();
      });

      rateInput.addEventListener('input', (e) => {
        item.rate = e.target.value === '' ? '' : parseFloat(e.target.value);
        updateRowAmount(item);
        recalculateAndRender();
        saveDraftDebounced();
      });

      perInput.addEventListener('input', (e) => {
        item.per = e.target.value;
        saveDraftDebounced();
      });

      removeBtn.addEventListener('click', () => {
        if (state.items.length > 1) {
          state.items = state.items.filter(it => it.id !== item.id);
          renderFormItems();
          recalculateAndRender();
          saveDraftDebounced();
        }
      });

      itemsTbody.appendChild(tr);
    });
  }

  function updateRowAmount(item) {
    const amtCell = document.getElementById(`row-amt-${item.id}`);
    if (amtCell) {
      const q = parseFloat(item.qty) || 0;
      const r = parseFloat(item.rate) || 0;
      const amt = (q * r);
      amtCell.textContent = `₹ ${amt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  }

  function addNewItem() {
    const defaultUnit = state.items.length > 0 ? (state.items[0].unit || 'PCS') : 'PCS';
    const newItem = {
      id: 'item-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      description: '',
      hsn: '',
      qty: '',
      unit: defaultUnit,
      rate: '',
      per: defaultUnit
    };
    state.items.push(newItem);
    renderFormItems();
    recalculateAndRender();
    saveDraftDebounced();

    // Focus newly added description
    const lastRow = itemsTbody.lastElementChild;
    if (lastRow) {
      const descInput = lastRow.querySelector('.item-desc-input');
      if (descInput) descInput.focus();
    }
  }

  /**
   * Recalculate invoice totals, GST taxes, round-off, and words
   */
  function recalculateAndRender() {
    const calcData = {
      items: state.items,
      taxType: state.taxType,
      taxRate: state.taxRate,
      autoRoundOff: state.autoRoundOff,
      manualRoundOff: state.manualRoundOff
    };

    const result = invoiceCalc.calculateInvoice(calcData);
    state.calculated = result;

    // Update Summary in Form
    summaryTaxableVal.textContent = `₹ ${result.formattedTaxableValue}`;

    if (state.taxType === 'intra') {
      summaryCgstRow.style.display = 'flex';
      summarySgstRow.style.display = 'flex';
      summaryIgstRow.style.display = 'none';

      summaryCgstLabel.textContent = `CGST (${result.cgstRate}%):`;
      summaryCgstVal.textContent = `₹ ${result.formattedCgstAmount}`;
      summarySgstLabel.textContent = `SGST (${result.sgstRate}%):`;
      summarySgstVal.textContent = `₹ ${result.formattedSgstAmount}`;
    } else {
      summaryCgstRow.style.display = 'none';
      summarySgstRow.style.display = 'none';
      summaryIgstRow.style.display = 'flex';

      summaryIgstLabel.textContent = `IGST (${result.igstRate}%):`;
      summaryIgstVal.textContent = `₹ ${result.formattedIgstAmount}`;
    }

    summaryRoundoffVal.textContent = `₹ ${result.formattedRoundOff}`;
    summaryFinalTotal.textContent = result.formattedFinalTotalWithSymbol;

    // Bill Amount Sync
    const billAmountInput = document.getElementById('bill-amount');
    if (billAmountInput) {
      billAmountInput.value = result.finalTotal > 0 ? result.formattedFinalTotal : '';
    }

    // Amount in Words
    const totalWords = numberToWordsIndian.amountToWords(result.finalTotal);
    const taxWords = numberToWordsIndian.amountToWords(result.totalTaxAmount);

    wordsPreviewTotal.textContent = totalWords;
    wordsPreviewTax.textContent = taxWords;

    return result;
  }

  /**
   * Populate the exact A4 Invoice preview from form fields and calculated results
   */
  function renderInvoicePreview() {
    const result = recalculateAndRender();

    // 1. Seller Details
    const sellerName = document.getElementById('seller-name').value.trim();
    const sellerAddr1 = document.getElementById('seller-address1').value.trim();
    const sellerAddr2 = document.getElementById('seller-address2').value.trim();
    const sellerCity = document.getElementById('seller-city').value.trim();
    const sellerTaluka = document.getElementById('seller-taluka').value.trim();
    const sellerDist = document.getElementById('seller-district').value.trim();
    const sellerState = document.getElementById('seller-state').value.trim();
    const sellerStateCode = document.getElementById('seller-state-code').value.trim();
    const sellerPincode = document.getElementById('seller-pincode').value.trim();
    const sellerUdyam = document.getElementById('seller-udyam').value.trim();
    const sellerGstin = document.getElementById('seller-gstin').value.trim();
    const sellerEmail = document.getElementById('seller-email').value.trim();
    const sellerPan = document.getElementById('seller-pan').value.trim();

    document.getElementById('inv-seller-name').innerHTML = escapeHtml(sellerName) || '&nbsp;';
    document.getElementById('inv-seller-addr1').innerHTML = escapeHtml(sellerAddr1) || '&nbsp;';
    document.getElementById('inv-seller-city').innerHTML = escapeHtml(sellerCity || sellerAddr2) || '&nbsp;';

    // Location line Taluka & District
    let distLine = '';
    if (sellerTaluka && sellerDist) {
      distLine = `${sellerTaluka},Dist.-${sellerDist}`;
    } else if (sellerTaluka) {
      distLine = sellerTaluka;
    } else if (sellerDist) {
      distLine = `Dist.-${sellerDist}`;
    }
    if (sellerPincode) distLine += ` - ${sellerPincode}`;
    document.getElementById('inv-seller-dist').innerHTML = escapeHtml(distLine) || '&nbsp;';

    // UDYAM
    const udyamRow = document.getElementById('inv-seller-udyam-row');
    if (sellerUdyam) {
      udyamRow.style.display = 'block';
      document.getElementById('inv-seller-udyam').textContent = sellerUdyam;
    } else {
      udyamRow.style.display = 'none';
    }

    document.getElementById('inv-seller-gstin').textContent = sellerGstin;
    document.getElementById('inv-seller-state').textContent = sellerState;
    document.getElementById('inv-seller-state-code').textContent = sellerStateCode;
    const sellerCodeSpan = document.getElementById('inv-seller-code-span');
    if (sellerCodeSpan) {
      sellerCodeSpan.style.display = sellerStateCode ? 'inline' : 'none';
    }

    // Email
    const emailRow = document.getElementById('inv-seller-email-row');
    if (sellerEmail) {
      emailRow.style.display = 'block';
      document.getElementById('inv-seller-email').textContent = sellerEmail;
    } else {
      emailRow.style.display = 'none';
    }

    // 2. Consignee Details
    const consigneeName = document.getElementById('consignee-name').value.trim();
    const consigneeAddr1 = document.getElementById('consignee-address1').value.trim();
    const consigneeAddr2 = document.getElementById('consignee-address2').value.trim();
    const consigneeCity = document.getElementById('consignee-city').value.trim();
    const consigneeDist = document.getElementById('consignee-district').value.trim();
    const consigneeState = document.getElementById('consignee-state').value.trim();
    const consigneeStateCode = document.getElementById('consignee-state-code').value.trim();
    const consigneeGstin = document.getElementById('consignee-gstin').value.trim();

    document.getElementById('inv-consignee-name').innerHTML = escapeHtml(consigneeName) || '&nbsp;';
    document.getElementById('inv-consignee-addr1').innerHTML = escapeHtml(consigneeAddr1) || '&nbsp;';
    document.getElementById('inv-consignee-addr2').innerHTML = escapeHtml(consigneeAddr2) || '&nbsp;';
    document.getElementById('inv-consignee-city').innerHTML = escapeHtml(consigneeCity) || '&nbsp;';
    document.getElementById('inv-consignee-dist').innerHTML = escapeHtml(consigneeDist) || '&nbsp;';
    document.getElementById('inv-consignee-gstin').textContent = consigneeGstin;
    document.getElementById('inv-consignee-state').textContent = consigneeState;
    document.getElementById('inv-consignee-state-code').textContent = consigneeStateCode;
    const consigneeCodeSpan = document.getElementById('inv-consignee-code-span');
    if (consigneeCodeSpan) {
      consigneeCodeSpan.style.display = consigneeStateCode ? 'inline' : 'none';
    }

    // 3. Buyer Details
    const buyerName = document.getElementById('buyer-name').value.trim();
    const buyerAddr1 = document.getElementById('buyer-address1').value.trim();
    const buyerAddr2 = document.getElementById('buyer-address2').value.trim();
    const buyerCity = document.getElementById('buyer-city').value.trim();
    const buyerDist = document.getElementById('buyer-district').value.trim();
    const buyerState = document.getElementById('buyer-state').value.trim();
    const buyerStateCode = document.getElementById('buyer-state-code').value.trim();
    const buyerGstin = document.getElementById('buyer-gstin').value.trim();

    document.getElementById('inv-buyer-name').innerHTML = escapeHtml(buyerName || consigneeName) || '&nbsp;';
    document.getElementById('inv-buyer-addr1').innerHTML = escapeHtml(buyerAddr1 || consigneeAddr1) || '&nbsp;';
    document.getElementById('inv-buyer-addr2').innerHTML = escapeHtml(buyerAddr2 || consigneeAddr2) || '&nbsp;';
    document.getElementById('inv-buyer-city').innerHTML = escapeHtml(buyerCity || consigneeCity) || '&nbsp;';
    document.getElementById('inv-buyer-dist').innerHTML = escapeHtml(buyerDist || consigneeDist) || '&nbsp;';
    document.getElementById('inv-buyer-gstin').textContent = buyerGstin || consigneeGstin;
    document.getElementById('inv-buyer-state').textContent = buyerState || consigneeState;
    document.getElementById('inv-buyer-state-code').textContent = buyerStateCode || consigneeStateCode;
    const buyerCodeSpan = document.getElementById('inv-buyer-code-span');
    if (buyerCodeSpan) {
      buyerCodeSpan.style.display = (buyerStateCode || consigneeStateCode) ? 'inline' : 'none';
    }

    // 4. Invoice Metadata
    const invoiceNo = document.getElementById('invoice-no').value.trim();
    const invoiceDate = document.getElementById('invoice-date').value.trim();
    const deliveryNote = document.getElementById('delivery-note').value.trim();
    const paymentTerms = document.getElementById('payment-terms').value.trim();
    const refNoDate = document.getElementById('ref-no-date').value.trim();
    const otherRefs = document.getElementById('other-refs').value.trim();
    const buyerOrderNo = document.getElementById('buyer-order-no').value.trim();
    const buyerOrderDate = document.getElementById('buyer-order-date').value.trim();
    const dispatchDocNo = document.getElementById('dispatch-doc-no').value.trim();
    const deliveryNoteDate = document.getElementById('delivery-note-date').value.trim();
    const dispatchedThrough = document.getElementById('dispatched-through').value.trim();
    const destination = document.getElementById('destination').value.trim();
    const termsOfDelivery = document.getElementById('terms-of-delivery').value.trim();

    document.getElementById('inv-meta-no').innerHTML = escapeHtml(invoiceNo) || '&nbsp;';
    document.getElementById('inv-meta-date').innerHTML = formatTallyDate(invoiceDate) || '&nbsp;';
    document.getElementById('inv-meta-delnote').innerHTML = escapeHtml(deliveryNote) || '&nbsp;';
    document.getElementById('inv-meta-payterms').innerHTML = escapeHtml(paymentTerms) || '&nbsp;';
    document.getElementById('inv-meta-ref').innerHTML = escapeHtml(refNoDate) || '&nbsp;';
    document.getElementById('inv-meta-otherref').innerHTML = escapeHtml(otherRefs) || '&nbsp;';
    document.getElementById('inv-meta-orderno').innerHTML = escapeHtml(buyerOrderNo) || '&nbsp;';
    document.getElementById('inv-meta-orderdate').innerHTML = formatTallyDate(buyerOrderDate) || '&nbsp;';
    document.getElementById('inv-meta-dispatchdoc').innerHTML = escapeHtml(dispatchDocNo) || '&nbsp;';
    document.getElementById('inv-meta-notedate').innerHTML = formatTallyDate(deliveryNoteDate) || '&nbsp;';
    document.getElementById('inv-meta-dispatchthrough').innerHTML = escapeHtml(dispatchedThrough) || '&nbsp;';
    document.getElementById('inv-meta-destination').innerHTML = escapeHtml(destination) || '&nbsp;';
    document.getElementById('inv-meta-terms').innerHTML = escapeHtml(termsOfDelivery) || '&nbsp;';

    // 5. Items Table Render
    const tbody = document.getElementById('inv-items-render-tbody');
    tbody.innerHTML = '';

    // Only render items that have descriptions entered
    const validItems = result.items.filter(it => it.description.trim() !== '');

    if (validItems.length > 0) {
      validItems.forEach((item, idx) => {
        const tr = document.createElement('tr');
        tr.className = 'item-row';
        tr.innerHTML = `
          <td class="inv-col-sl">${idx + 1}</td>
          <td class="inv-col-desc"><span class="inv-item-name">${escapeHtml(item.description)}</span></td>
          <td class="inv-col-hsn">${escapeHtml(item.hsn)}</td>
          <td class="inv-col-qty font-bold" style="font-weight:bold;">${item.formattedQty} ${item.unit}</td>
          <td class="inv-col-rate">${item.formattedRate}</td>
          <td class="inv-col-per">${item.per || item.unit}</td>
          <td class="inv-col-amt" style="font-weight:bold;">${item.formattedAmount}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    // Spacer rows so the table structure retains A4 proportions
    const spacerCount = Math.max(1, 5 - validItems.length);
    for (let i = 0; i < spacerCount; i++) {
      const spacerTr = document.createElement('tr');
      spacerTr.className = 'inv-items-spacer-row';
      spacerTr.innerHTML = `
        <td class="inv-col-sl">&nbsp;</td>
        <td class="inv-col-desc"></td>
        <td class="inv-col-hsn"></td>
        <td class="inv-col-qty"></td>
        <td class="inv-col-rate"></td>
        <td class="inv-col-per"></td>
        <td class="inv-col-amt"></td>
      `;
      tbody.appendChild(spacerTr);
    }

    // Subtotal Row in Amount column (only if items exist)
    if (validItems.length > 0) {
      const subtotalTr = document.createElement('tr');
      subtotalTr.className = 'inv-subtotal-row';
      subtotalTr.innerHTML = `
        <td class="inv-col-sl">&nbsp;</td>
        <td class="inv-col-desc"></td>
        <td class="inv-col-hsn"></td>
        <td class="inv-col-qty"></td>
        <td class="inv-col-rate"></td>
        <td class="inv-col-per"></td>
        <td class="inv-col-amt"><div class="inv-subtotal-val">${result.formattedTaxableValue}</div></td>
      `;
      tbody.appendChild(subtotalTr);

      // GST Taxes rows
      if (result.taxType === 'intra') {
        const cgstTr = document.createElement('tr');
        cgstTr.className = 'inv-tax-row';
        cgstTr.innerHTML = `
          <td class="inv-col-sl">&nbsp;</td>
          <td class="inv-col-desc inv-tax-label">CGST</td>
          <td class="inv-col-hsn"></td>
          <td class="inv-col-qty"></td>
          <td class="inv-col-rate"></td>
          <td class="inv-col-per"></td>
          <td class="inv-col-amt">${result.formattedCgstAmount}</td>
        `;
        tbody.appendChild(cgstTr);

        const sgstTr = document.createElement('tr');
        sgstTr.className = 'inv-tax-row';
        sgstTr.innerHTML = `
          <td class="inv-col-sl">&nbsp;</td>
          <td class="inv-col-desc inv-tax-label">SGST</td>
          <td class="inv-col-hsn"></td>
          <td class="inv-col-qty"></td>
          <td class="inv-col-rate"></td>
          <td class="inv-col-per"></td>
          <td class="inv-col-amt">${result.formattedSgstAmount}</td>
        `;
        tbody.appendChild(sgstTr);
      } else {
        const igstTr = document.createElement('tr');
        igstTr.className = 'inv-tax-row';
        igstTr.innerHTML = `
          <td class="inv-col-sl">&nbsp;</td>
          <td class="inv-col-desc inv-tax-label">IGST</td>
          <td class="inv-col-hsn"></td>
          <td class="inv-col-qty"></td>
          <td class="inv-col-rate"></td>
          <td class="inv-col-per"></td>
          <td class="inv-col-amt">${result.formattedIgstAmount}</td>
        `;
        tbody.appendChild(igstTr);
      }

      // Round Off row
      const roundOffTr = document.createElement('tr');
      roundOffTr.className = 'inv-tax-row';
      roundOffTr.innerHTML = `
        <td class="inv-col-sl">&nbsp;</td>
        <td class="inv-col-desc inv-tax-label">Round Off</td>
        <td class="inv-col-hsn"></td>
        <td class="inv-col-qty"></td>
        <td class="inv-col-rate"></td>
        <td class="inv-col-per"></td>
        <td class="inv-col-amt">${result.formattedRoundOff}</td>
      `;
      tbody.appendChild(roundOffTr);

      // Bill Details row
      const billRefType = document.getElementById('bill-ref-type').value;
      const billRefNo = document.getElementById('bill-ref-no').value.trim() || invoiceNo;
      const billType = document.getElementById('bill-type').value;

      if (billRefNo) {
        const billTr = document.createElement('tr');
        billTr.className = 'inv-tax-row';
        billTr.innerHTML = `
          <td class="inv-col-sl">&nbsp;</td>
          <td class="inv-col-desc">
            <div class="inv-bill-details-area">
              <div class="inv-bill-title">Bill Details:</div>
              <div class="inv-bill-entry">
                <span>${escapeHtml(billRefType)}&nbsp;&nbsp;${escapeHtml(billRefNo)}</span>
                <span>${result.formattedFinalTotal}</span>
                <span><em>${billType}</em></span>
              </div>
            </div>
          </td>
          <td class="inv-col-hsn"></td>
          <td class="inv-col-qty"></td>
          <td class="inv-col-rate"></td>
          <td class="inv-col-per"></td>
          <td class="inv-col-amt"></td>
        `;
        tbody.appendChild(billTr);
      }
    }

    // Footer Total
    document.getElementById('inv-total-qty').textContent = validItems.length > 0 ? result.formattedTotalQuantity : '';
    document.getElementById('inv-total-amount').textContent = validItems.length > 0 ? `₹ ${result.formattedFinalTotal}` : '₹ 0.00';

    // 6. Amount in Words
    const totalWords = numberToWordsIndian.amountToWords(result.finalTotal);
    document.getElementById('inv-words-total').textContent = totalWords;

    // 7. HSN Summary Table
    renderHsnSummaryTable(result, validItems.length > 0);

    // 8. Tax in Words & PAN
    const taxWords = numberToWordsIndian.amountToWords(result.totalTaxAmount);
    document.getElementById('inv-words-tax').textContent = taxWords;
    document.getElementById('inv-pan-val').textContent = sellerPan;

    // 9. Declaration & Signatory
    const declText = document.getElementById('declaration-text').value.trim();
    const signLabel = document.getElementById('signatory-label').value.trim();
    document.getElementById('inv-declaration-display').textContent = declText;
    document.getElementById('inv-sign-company').textContent = sellerName;
    document.getElementById('inv-sign-label').textContent = signLabel || 'Authorised Signatory';
  }

  /**
   * Render the HSN/SAC Tax Summary Table
   */
  function renderHsnSummaryTable(result, hasItems) {
    const thead = document.getElementById('inv-hsn-thead');
    const tbody = document.getElementById('inv-hsn-tbody');
    const tfoot = document.getElementById('inv-hsn-tfoot');

    thead.innerHTML = '';
    tbody.innerHTML = '';
    tfoot.innerHTML = '';

    if (result.taxType === 'intra') {
      thead.innerHTML = `
        <tr>
          <th rowspan="2" style="width: 15%;">HSN/SAC</th>
          <th rowspan="2" style="width: 15%;" class="text-right">Taxable<br>Value</th>
          <th colspan="2" style="width: 25%;">CGST</th>
          <th colspan="2" style="width: 25%;">SGST/UTGST</th>
          <th rowspan="2" style="width: 20%;" class="text-right">Total<br>Tax Amount</th>
        </tr>
        <tr>
          <th style="width: 10%;">Rate</th>
          <th style="width: 15%;" class="text-right">Amount</th>
          <th style="width: 10%;">Rate</th>
          <th style="width: 15%;" class="text-right">Amount</th>
        </tr>
      `;

      if (hasItems) {
        result.hsnSummary.forEach(row => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${escapeHtml(row.hsn)}</td>
            <td class="text-right">${row.formattedTaxableValue}</td>
            <td>${row.cgstRate}</td>
            <td class="text-right">${row.formattedCgstAmount}</td>
            <td>${row.sgstRate}</td>
            <td class="text-right">${row.formattedSgstAmount}</td>
            <td class="text-right">${row.formattedTotalTax}</td>
          `;
          tbody.appendChild(tr);
        });

        tfoot.innerHTML = `
          <tr class="total-tax-row">
            <td style="text-align: right; font-weight: bold;">Total</td>
            <td class="text-right">${result.formattedTaxableValue}</td>
            <td></td>
            <td class="text-right">${result.formattedCgstAmount}</td>
            <td></td>
            <td class="text-right">${result.formattedSgstAmount}</td>
            <td class="text-right">${result.formattedTotalTaxAmount}</td>
          </tr>
        `;
      } else {
        // Clean empty row for preview template
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>&nbsp;</td>
          <td class="text-right">0.00</td>
          <td></td>
          <td class="text-right">0.00</td>
          <td></td>
          <td class="text-right">0.00</td>
          <td class="text-right">0.00</td>
        `;
        tbody.appendChild(tr);

        tfoot.innerHTML = `
          <tr class="total-tax-row">
            <td style="text-align: right; font-weight: bold;">Total</td>
            <td class="text-right">0.00</td>
            <td></td>
            <td class="text-right">0.00</td>
            <td></td>
            <td class="text-right">0.00</td>
            <td class="text-right">0.00</td>
          </tr>
        `;
      }
    } else {
      // Inter-State (IGST)
      thead.innerHTML = `
        <tr>
          <th rowspan="2" style="width: 20%;">HSN/SAC</th>
          <th rowspan="2" style="width: 25%;" class="text-right">Taxable<br>Value</th>
          <th colspan="2" style="width: 30%;">IGST</th>
          <th rowspan="2" style="width: 25%;" class="text-right">Total<br>Tax Amount</th>
        </tr>
        <tr>
          <th style="width: 12%;">Rate</th>
          <th style="width: 18%;" class="text-right">Amount</th>
        </tr>
      `;

      if (hasItems) {
        result.hsnSummary.forEach(row => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${escapeHtml(row.hsn)}</td>
            <td class="text-right">${row.formattedTaxableValue}</td>
            <td>${row.igstRate}</td>
            <td class="text-right">${row.formattedIgstAmount}</td>
            <td class="text-right">${row.formattedTotalTax}</td>
          `;
          tbody.appendChild(tr);
        });

        tfoot.innerHTML = `
          <tr class="total-tax-row">
            <td style="text-align: right; font-weight: bold;">Total</td>
            <td class="text-right">${result.formattedTaxableValue}</td>
            <td></td>
            <td class="text-right">${result.formattedIgstAmount}</td>
            <td class="text-right">${result.formattedTotalTaxAmount}</td>
          </tr>
        `;
      } else {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>&nbsp;</td>
          <td class="text-right">0.00</td>
          <td></td>
          <td class="text-right">0.00</td>
          <td class="text-right">0.00</td>
        `;
        tbody.appendChild(tr);

        tfoot.innerHTML = `
          <tr class="total-tax-row">
            <td style="text-align: right; font-weight: bold;">Total</td>
            <td class="text-right">0.00</td>
            <td></td>
            <td class="text-right">0.00</td>
            <td class="text-right">0.00</td>
          </tr>
        `;
      }
    }
  }

  /**
   * Helper: Escape HTML string
   */
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Sync Consignee to Buyer when "Same as Consignee" is active
   */
  function syncConsigneeToBuyer() {
    if (!chkSameAsConsignee.checked) return;

    document.getElementById('buyer-name').value = document.getElementById('consignee-name').value;
    document.getElementById('buyer-address1').value = document.getElementById('consignee-address1').value;
    document.getElementById('buyer-address2').value = document.getElementById('consignee-address2').value;
    document.getElementById('buyer-city').value = document.getElementById('consignee-city').value;
    document.getElementById('buyer-district').value = document.getElementById('consignee-district').value;
    document.getElementById('buyer-state').value = document.getElementById('consignee-state').value;
    document.getElementById('buyer-state-code').value = document.getElementById('consignee-state-code').value;
    document.getElementById('buyer-pincode').value = document.getElementById('consignee-pincode').value;
    document.getElementById('buyer-gstin').value = document.getElementById('consignee-gstin').value;
  }

  function toggleBuyerFields(disabled) {
    const buyerFields = [
      'buyer-name', 'buyer-address1', 'buyer-address2', 'buyer-city',
      'buyer-district', 'buyer-state', 'buyer-state-code', 'buyer-pincode', 'buyer-gstin'
    ];
    buyerFields.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.readOnly = disabled;
    });
  }

  /**
   * Fill Form with given Data Object
   */
  function populateForm(data) {
    if (!data) return;

    // Seller
    if (data.seller) {
      document.getElementById('seller-name').value = data.seller.name || '';
      document.getElementById('seller-pan').value = data.seller.pan || '';
      document.getElementById('seller-address1').value = data.seller.address1 || '';
      document.getElementById('seller-address2').value = data.seller.address2 || '';
      document.getElementById('seller-city').value = data.seller.city || '';
      document.getElementById('seller-taluka').value = data.seller.taluka || '';
      document.getElementById('seller-district').value = data.seller.district || '';
      document.getElementById('seller-pincode').value = data.seller.pincode || '';
      document.getElementById('seller-state').value = data.seller.state || '';
      document.getElementById('seller-state-code').value = data.seller.stateCode || '';
      document.getElementById('seller-gstin').value = data.seller.gstin || '';
      document.getElementById('seller-udyam').value = data.seller.udyam || '';
      document.getElementById('seller-email').value = data.seller.email || '';

      document.getElementById('signatory-company-display').value = data.seller.name || '';
    }

    // Consignee
    if (data.consignee) {
      document.getElementById('consignee-name').value = data.consignee.name || '';
      document.getElementById('consignee-address1').value = data.consignee.address1 || '';
      document.getElementById('consignee-address2').value = data.consignee.address2 || '';
      document.getElementById('consignee-city').value = data.consignee.city || '';
      document.getElementById('consignee-district').value = data.consignee.district || '';
      document.getElementById('consignee-state').value = data.consignee.state || '';
      document.getElementById('consignee-state-code').value = data.consignee.stateCode || '';
      document.getElementById('consignee-pincode').value = data.consignee.pincode || '';
      document.getElementById('consignee-gstin').value = data.consignee.gstin || '';
    }

    // Buyer
    chkSameAsConsignee.checked = !!data.buyerSameAsConsignee;
    toggleBuyerFields(chkSameAsConsignee.checked);

    if (chkSameAsConsignee.checked) {
      syncConsigneeToBuyer();
    } else if (data.buyer) {
      document.getElementById('buyer-name').value = data.buyer.name || '';
      document.getElementById('buyer-address1').value = data.buyer.address1 || '';
      document.getElementById('buyer-address2').value = data.buyer.address2 || '';
      document.getElementById('buyer-city').value = data.buyer.city || '';
      document.getElementById('buyer-district').value = data.buyer.district || '';
      document.getElementById('buyer-state').value = data.buyer.state || '';
      document.getElementById('buyer-state-code').value = data.buyer.stateCode || '';
      document.getElementById('buyer-pincode').value = data.buyer.pincode || '';
      document.getElementById('buyer-gstin').value = data.buyer.gstin || '';
    }

    // Metadata
    if (data.meta) {
      document.getElementById('invoice-no').value = data.meta.invoiceNo || '';
      document.getElementById('invoice-date').value = data.meta.invoiceDate || '';
      document.getElementById('delivery-note').value = data.meta.deliveryNote || '';
      document.getElementById('payment-terms').value = data.meta.paymentTerms || '';
      document.getElementById('ref-no-date').value = data.meta.refNoAndDate || '';
      document.getElementById('other-refs').value = data.meta.otherReferences || '';
      document.getElementById('buyer-order-no').value = data.meta.buyerOrderNo || '';
      document.getElementById('buyer-order-date').value = data.meta.buyerOrderDate || '';
      document.getElementById('dispatch-doc-no').value = data.meta.dispatchDocNo || '';
      document.getElementById('delivery-note-date').value = data.meta.deliveryNoteDate || '';
      document.getElementById('dispatched-through').value = data.meta.dispatchedThrough || '';
      document.getElementById('destination').value = data.meta.destination || '';
      document.getElementById('terms-of-delivery').value = data.meta.termsOfDelivery || '';
    }

    // Items
    state.items = data.items && data.items.length > 0 ? JSON.parse(JSON.stringify(data.items)) : [
      { id: 'item-1', description: '', hsn: '', qty: '', unit: 'PCS', rate: '', per: 'PCS' }
    ];
    renderFormItems();

    // Bill Details
    if (data.billDetails) {
      document.getElementById('bill-ref-type').value = data.billDetails.refType || 'New Ref';
      document.getElementById('bill-ref-no').value = data.billDetails.refNo || '';
      document.getElementById('bill-type').value = data.billDetails.type || 'Dr';
    }

    // Tax Config
    if (data.taxConfig) {
      state.taxType = data.taxConfig.taxType || 'intra';
      taxTypeSelect.value = state.taxType;

      const parsedTaxRate = parseFloat(data.taxConfig.taxRate);
      state.taxRate = !isNaN(parsedTaxRate) ? parsedTaxRate : 5.0;
      const presetValues = ['0', '5', '12', '18', '28'];
      if (presetValues.includes(String(state.taxRate))) {
        taxRatePreset.value = String(state.taxRate);
        customRateWrapper.style.display = 'none';
      } else {
        taxRatePreset.value = 'custom';
        customRateWrapper.style.display = 'grid';
        customTaxRateInput.value = state.taxRate;
      }

      state.autoRoundOff = data.taxConfig.autoRoundOff !== false;
      chkAutoRoundoff.checked = state.autoRoundOff;
    }

    // Declaration & Signatory
    if (data.declaration) {
      document.getElementById('declaration-text').value = data.declaration.text || 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.';
      document.getElementById('signatory-label').value = data.declaration.signatoryLabel || 'Authorised Signatory';
    }

    recalculateAndRender();
  }

  /**
   * Collect entire form state into JSON object
   */
  function collectFormData() {
    return {
      seller: {
        name: document.getElementById('seller-name').value.trim(),
        pan: document.getElementById('seller-pan').value.trim(),
        address1: document.getElementById('seller-address1').value.trim(),
        address2: document.getElementById('seller-address2').value.trim(),
        city: document.getElementById('seller-city').value.trim(),
        taluka: document.getElementById('seller-taluka').value.trim(),
        district: document.getElementById('seller-district').value.trim(),
        pincode: document.getElementById('seller-pincode').value.trim(),
        state: document.getElementById('seller-state').value.trim(),
        stateCode: document.getElementById('seller-state-code').value.trim(),
        gstin: document.getElementById('seller-gstin').value.trim(),
        udyam: document.getElementById('seller-udyam').value.trim(),
        email: document.getElementById('seller-email').value.trim()
      },
      consignee: {
        name: document.getElementById('consignee-name').value.trim(),
        address1: document.getElementById('consignee-address1').value.trim(),
        address2: document.getElementById('consignee-address2').value.trim(),
        city: document.getElementById('consignee-city').value.trim(),
        district: document.getElementById('consignee-district').value.trim(),
        state: document.getElementById('consignee-state').value.trim(),
        stateCode: document.getElementById('consignee-state-code').value.trim(),
        pincode: document.getElementById('consignee-pincode').value.trim(),
        gstin: document.getElementById('consignee-gstin').value.trim()
      },
      buyerSameAsConsignee: chkSameAsConsignee.checked,
      buyer: {
        name: document.getElementById('buyer-name').value.trim(),
        address1: document.getElementById('buyer-address1').value.trim(),
        address2: document.getElementById('buyer-address2').value.trim(),
        city: document.getElementById('buyer-city').value.trim(),
        district: document.getElementById('buyer-district').value.trim(),
        state: document.getElementById('buyer-state').value.trim(),
        stateCode: document.getElementById('buyer-state-code').value.trim(),
        pincode: document.getElementById('buyer-pincode').value.trim(),
        gstin: document.getElementById('buyer-gstin').value.trim()
      },
      meta: {
        invoiceNo: document.getElementById('invoice-no').value.trim(),
        invoiceDate: document.getElementById('invoice-date').value.trim(),
        deliveryNote: document.getElementById('delivery-note').value.trim(),
        paymentTerms: document.getElementById('payment-terms').value.trim(),
        refNoAndDate: document.getElementById('ref-no-date').value.trim(),
        otherReferences: document.getElementById('other-refs').value.trim(),
        buyerOrderNo: document.getElementById('buyer-order-no').value.trim(),
        buyerOrderDate: document.getElementById('buyer-order-date').value.trim(),
        dispatchDocNo: document.getElementById('dispatch-doc-no').value.trim(),
        deliveryNoteDate: document.getElementById('delivery-note-date').value.trim(),
        dispatchedThrough: document.getElementById('dispatched-through').value.trim(),
        destination: document.getElementById('destination').value.trim(),
        termsOfDelivery: document.getElementById('terms-of-delivery').value.trim()
      },
      items: state.items,
      billDetails: {
        refType: document.getElementById('bill-ref-type').value,
        refNo: document.getElementById('bill-ref-no').value.trim(),
        type: document.getElementById('bill-type').value
      },
      taxConfig: {
        taxType: state.taxType,
        taxRate: state.taxRate,
        autoRoundOff: state.autoRoundOff
      },
      declaration: {
        text: document.getElementById('declaration-text').value.trim(),
        signatoryLabel: document.getElementById('signatory-label').value.trim()
      }
    };
  }

  // Debounced auto-save draft
  let draftTimeout = null;
  function saveDraftDebounced() {
    clearTimeout(draftTimeout);
    draftTimeout = setTimeout(() => {
      const data = collectFormData();
      invoiceStorage.saveDraft(data);
    }, 600);
  }

  /**
   * Zoom controls for preview
   */
  function applyZoom(level) {
    state.zoomLevel = Math.max(0.4, Math.min(1.6, level));
    invoiceSheet.style.transform = `scale(${state.zoomLevel})`;
    invoiceSheet.style.transformOrigin = 'top center';
    zoomLabel.textContent = `${Math.round(state.zoomLevel * 100)}%`;

    // Adjust container min height to prevent clipping
    const currentHeight = invoiceSheet.offsetHeight;
    invoiceWrapper.style.minHeight = `${currentHeight * state.zoomLevel + 60}px`;
  }

  function setFitZoom() {
    const containerWidth = invoiceWrapper.clientWidth - 30;
    const sheetWidth = 794; // approx A4 width in px at 96 dpi (210mm)
    if (containerWidth < sheetWidth) {
      const ratio = containerWidth / sheetWidth;
      applyZoom(ratio);
    } else {
      applyZoom(1.0);
    }
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================

  // Tab View Switcher
  tabFormBtn.addEventListener('click', () => switchView('form'));
  tabPreviewBtn.addEventListener('click', () => switchView('preview'));
  btnBackToForm.addEventListener('click', () => switchView('form'));

  // Form Submission
  invoiceForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (validateForm()) {
      switchView('preview');
    }
  });

  // Add Item Buttons
  btnAddItem.addEventListener('click', addNewItem);
  btnAddItemBottom.addEventListener('click', addNewItem);

  // Save Seller Details to LocalStorage
  btnSaveSeller.addEventListener('click', () => {
    const sellerData = {
      name: document.getElementById('seller-name').value.trim(),
      pan: document.getElementById('seller-pan').value.trim(),
      address1: document.getElementById('seller-address1').value.trim(),
      address2: document.getElementById('seller-address2').value.trim(),
      city: document.getElementById('seller-city').value.trim(),
      taluka: document.getElementById('seller-taluka').value.trim(),
      district: document.getElementById('seller-district').value.trim(),
      pincode: document.getElementById('seller-pincode').value.trim(),
      state: document.getElementById('seller-state').value.trim(),
      stateCode: document.getElementById('seller-state-code').value.trim(),
      gstin: document.getElementById('seller-gstin').value.trim(),
      udyam: document.getElementById('seller-udyam').value.trim(),
      email: document.getElementById('seller-email').value.trim()
    };

    if (!sellerData.name) {
      showToast('Please enter Company Name before saving', 'danger');
      return;
    }

    invoiceStorage.saveSellerDetails(sellerData);
    showToast('Company details saved to browser memory! They will load automatically for new invoices.', 'success');
  });

  // Reset Form Button
  btnResetForm.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset this invoice? All unsaved changes will be cleared.')) {
      invoiceStorage.clearDraft();
      const blankData = invoiceSampleData.getBlankData();
      const savedSeller = invoiceStorage.getSavedSellerDetails();
      if (savedSeller) {
        blankData.seller = savedSeller;
      }
      populateForm(blankData);
      showToast('Form has been reset to a blank invoice', 'info');
    }
  });

  // Consignee input events -> mirror to Buyer if Same As Consignee is checked
  const consigneeInputIds = [
    'consignee-name', 'consignee-address1', 'consignee-address2', 'consignee-city',
    'consignee-district', 'consignee-state', 'consignee-state-code', 'consignee-pincode', 'consignee-gstin'
  ];
  consigneeInputIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        if (chkSameAsConsignee.checked) {
          syncConsigneeToBuyer();
        }
        saveDraftDebounced();
      });
    }
  });

  // Same As Consignee Checkbox Toggle
  chkSameAsConsignee.addEventListener('change', (e) => {
    toggleBuyerFields(e.target.checked);
    if (e.target.checked) {
      syncConsigneeToBuyer();
    }
    saveDraftDebounced();
  });

  // Seller PAN auto-syncs with Company PAN
  document.getElementById('seller-pan').addEventListener('input', () => {
    saveDraftDebounced();
  });

  // Company Name auto-syncs with signatory company display
  document.getElementById('seller-name').addEventListener('input', (e) => {
    document.getElementById('signatory-company-display').value = e.target.value;
    saveDraftDebounced();
  });

  // Invoice No. sync with Bill Reference No.
  document.getElementById('invoice-no').addEventListener('input', (e) => {
    const billRef = document.getElementById('bill-ref-no');
    if (!billRef.value || billRef.dataset.userEdited !== 'true') {
      billRef.value = e.target.value;
    }
    saveDraftDebounced();
  });

  document.getElementById('bill-ref-no').addEventListener('input', () => {
    document.getElementById('bill-ref-no').dataset.userEdited = 'true';
    saveDraftDebounced();
  });

  // Tax Type Select Change
  taxTypeSelect.addEventListener('change', (e) => {
    state.taxType = e.target.value;
    recalculateAndRender();
    saveDraftDebounced();
  });

  // Tax Rate Preset Change
  taxRatePreset.addEventListener('change', (e) => {
    if (e.target.value === 'custom') {
      customRateWrapper.style.display = 'grid';
      state.taxRate = parseFloat(customTaxRateInput.value) || 0;
    } else {
      customRateWrapper.style.display = 'none';
      state.taxRate = parseFloat(e.target.value) || 0;
    }
    recalculateAndRender();
    saveDraftDebounced();
  });

  customTaxRateInput.addEventListener('input', (e) => {
    state.taxRate = parseFloat(e.target.value) || 0;
    recalculateAndRender();
    saveDraftDebounced();
  });

  // Auto Round Off Checkbox
  chkAutoRoundoff.addEventListener('change', (e) => {
    state.autoRoundOff = e.target.checked;
    recalculateAndRender();
    saveDraftDebounced();
  });

  // Print Invoice
  btnPrintInvoice.addEventListener('click', () => {
    const prevZoom = state.zoomLevel;
    invoiceSheet.style.transform = 'none';
    window.print();
    setTimeout(() => {
      applyZoom(prevZoom);
    }, 500);
  });

  // Download PDF (triggers print dialog with PDF preset instruction)
  btnDownloadPdf.addEventListener('click', () => {
    showToast('Tip: In the Print dialog, set Destination to "Save as PDF" and Margins to "None" or "Default"', 'info');
    setTimeout(() => {
      const prevZoom = state.zoomLevel;
      invoiceSheet.style.transform = 'none';
      window.print();
      setTimeout(() => applyZoom(prevZoom), 500);
    }, 600);
  });

  // Zoom Controls
  btnZoomIn.addEventListener('click', () => applyZoom(state.zoomLevel + 0.1));
  btnZoomOut.addEventListener('click', () => applyZoom(state.zoomLevel - 0.1));
  btnZoomFit.addEventListener('click', setFitZoom);

  // Form input change listener for auto draft
  invoiceForm.addEventListener('input', saveDraftDebounced);

  // Window resize handler for fit zoom
  window.addEventListener('resize', () => {
    if (state.activeTab === 'preview' && window.innerWidth < 900) {
      setFitZoom();
    }
  });

  // =========================================================================
  // INITIALIZATION ON PAGE LOAD
  // =========================================================================

  // Purge any legacy reference demo data previously stored in localStorage
  invoiceStorage.purgeLegacyDemoData();

  // Load active draft or initialize with completely blank template
  const savedDraft = invoiceStorage.getDraft();
  if (savedDraft) {
    populateForm(savedDraft);
  } else {
    const blankData = invoiceSampleData.getBlankData();
    const savedSeller = invoiceStorage.getSavedSellerDetails();
    if (savedSeller) {
      blankData.seller = savedSeller;
    }
    populateForm(blankData);
  }

});

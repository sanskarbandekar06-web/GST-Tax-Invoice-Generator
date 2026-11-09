/**
 * Default Blank Data Template for GST Tax Invoice
 * Completely clean with no pre-filled sample/reference data
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.invoiceSampleData = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const blankInvoiceData = {
    seller: {
      name: '',
      address1: '',
      address2: '',
      city: '',
      district: '',
      taluka: '',
      state: '',
      stateCode: '',
      pincode: '',
      udyam: '',
      gstin: '',
      email: '',
      pan: ''
    },
    consignee: {
      name: '',
      address1: '',
      address2: '',
      city: '',
      district: '',
      state: '',
      stateCode: '',
      pincode: '',
      gstin: ''
    },
    buyerSameAsConsignee: true,
    buyer: {
      name: '',
      address1: '',
      address2: '',
      city: '',
      district: '',
      state: '',
      stateCode: '',
      pincode: '',
      gstin: ''
    },
    meta: {
      invoiceNo: '',
      invoiceDate: '',
      deliveryNote: '',
      paymentTerms: '',
      refNoAndDate: '',
      otherReferences: '',
      buyerOrderNo: '',
      buyerOrderDate: '',
      dispatchDocNo: '',
      deliveryNoteDate: '',
      dispatchedThrough: '',
      destination: '',
      termsOfDelivery: ''
    },
    items: [
      {
        id: 'item-1',
        description: '',
        hsn: '',
        qty: '',
        unit: 'PCS',
        rate: '',
        per: 'PCS'
      }
    ],
    billDetails: {
      refType: 'New Ref',
      refNo: '',
      amount: '',
      type: 'Dr'
    },
    taxConfig: {
      taxType: 'intra',
      taxRate: 5.0,
      autoRoundOff: true,
      manualRoundOff: 0
    },
    declaration: {
      text: 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
      companyPan: '',
      signatoryLabel: 'Authorised Signatory'
    }
  };

  return {
    getBlankData: () => JSON.parse(JSON.stringify(blankInvoiceData))
  };
});

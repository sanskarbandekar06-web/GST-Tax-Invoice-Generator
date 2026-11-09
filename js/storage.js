/**
 * Storage Manager for GST Invoice Generator
 * Handles localStorage for seller profiles and draft persistence
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.invoiceStorage = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const SELLER_KEY = 'gst_invoice_saved_seller';
  const DRAFT_KEY = 'gst_invoice_active_draft';

  function saveSellerDetails(sellerData) {
    try {
      localStorage.setItem(SELLER_KEY, JSON.stringify(sellerData));
      return true;
    } catch (e) {
      console.error('Failed to save seller details to localStorage', e);
      return false;
    }
  }

  function getSavedSellerDetails() {
    try {
      const data = localStorage.getItem(SELLER_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to read seller details from localStorage', e);
      return null;
    }
  }

  function clearSellerDetails() {
    try {
      localStorage.removeItem(SELLER_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  function saveDraft(invoiceData) {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(invoiceData));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getDraft() {
    try {
      const data = localStorage.getItem(DRAFT_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Purges any previously auto-saved reference demo data (Soham Enterprises / Nakshtra Builders)
   * while keeping genuine client company information intact.
   */
  function purgeLegacyDemoData() {
    try {
      const draft = getDraft();
      if (draft) {
        if (draft.seller?.name === 'Soham Enterprises' || draft.consignee?.name === 'Nakshtra Builders') {
          clearDraft();
        }
      }
      const seller = getSavedSellerDetails();
      if (seller && seller.name === 'Soham Enterprises') {
        clearSellerDetails();
      }
    } catch (e) {
      console.warn('Could not purge legacy demo data', e);
    }
  }

  return {
    saveSellerDetails,
    getSavedSellerDetails,
    clearSellerDetails,
    saveDraft,
    getDraft,
    clearDraft,
    purgeLegacyDemoData
  };
});

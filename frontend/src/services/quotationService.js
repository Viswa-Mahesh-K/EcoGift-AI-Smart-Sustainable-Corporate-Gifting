
import API from "./api";

const quotationService = {

  // Generate quotation
  generateQuotation: async (quotationData) => {
    const response = await API.post(
      "/quotations/generate",
      quotationData
    );

    return response.data;
  },

  // Get quotation by ID
  getQuotationById: async (id) => {
    const response = await API.get(
      `/quotations/${id}`
    );

    return response.data;
  },

  // Get all customer quotations (or all platform quotations for Admin when includeAll=true)
  getAllQuotations: async (includeAll = false) => {
    const response = await API.get("/quotations", {
      params: includeAll ? { all: true } : {}
    });
    return response.data;
  },

  // Download quotation as PDF
  downloadQuotationPDF: async (id) => {
    const response = await API.get(
      `/quotations/${id}/pdf`,
      {
        responseType: "blob"
      }
    );

    const fileURL = window.URL.createObjectURL(
      new Blob([response.data], {
        type: "application/pdf"
      })
    );

    const link = document.createElement("a");
    link.href = fileURL;
    link.download = `quotation-${id}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(fileURL);
  },

  // Accept quotation
  acceptQuotation: async (id) => {
    const response = await API.put(
      `/quotations/${id}/accept`
    );

    return response.data;
  },

  // Reject quotation
  rejectQuotation: async (id, reason = "") => {
    const response = await API.patch(`/quotations/${id}/reject`, { reason });
    return response.data;
  },

  // Request quotation revision
  requestRevision: async (id, notes = "") => {
    const response = await API.patch(`/quotations/${id}/revision`, { notes });
    return response.data;
  },

  // Seller: Respond to quotation containing seller products
  respondQuotationSeller: async (id, status, notes = "") => {
    const response = await API.patch(`/quotations/${id}/respond`, { status, notes });
    return response.data;
  },

  // Admin: Update quotation status
  updateQuotationStatusAdmin: async (id, status, notes = "") => {
    const response = await API.patch(`/quotations/${id}/status`, { status, notes });
    return response.data;
  }

};

export default quotationService;

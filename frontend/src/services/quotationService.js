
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

  // Get all customer quotations
  getAllQuotations: async () => {
    const response = await API.get("/quotations");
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
  }

};

export default quotationService;

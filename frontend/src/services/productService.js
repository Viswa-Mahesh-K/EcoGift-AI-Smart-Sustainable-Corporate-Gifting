
import API from "./api";

const productService = {

  // Get all products
  getAllProducts: async (params = {}) => {
    const response = await API.get("/products", { params });
    return response.data;
  },

  // Get product by ID
  getProductById: async (id) => {
    const response = await API.get(`/products/${id}`);
    return response.data;
  },

  // Add new product (Admin)
  addProduct: async (productData) => {
    const response = await API.post(
      "/products",
      productData
    );

    return response.data;
  },

  // Update product (Admin)
  updateProduct: async (id, productData) => {
    const response = await API.put(
      `/products/${id}`,
      productData
    );

    return response.data;
  },

  // Delete product (Admin)
  deleteProduct: async (id) => {
    const response = await API.delete(`/products/${id}`);
    return response.data;
  },

  // Search products
  searchProducts: async (keyword) => {
    const response = await API.get("/products/search", {
      params: { keyword }
    });

    return response.data;
  }

};

export default productService;

export const buildOpenApiSpec = (baseUrl = "http://localhost:8081") => ({
  openapi: "3.0.3",
  info: {
    title: "EcoGifts AI Shopping & Multi-Vendor Gifting Ecosystem API",
    version: "2.0.0",
    description:
      "REST + WebSocket APIs for Three-Role Commerce (ADMIN, SELLER, BUYER), 15 AI/3D Gifting Features, Razorpay/Sandbox Payments, Negotiations, Returns, Scheduled Surprises, Collaborative Rooms, and Digital Gift Memory Vault."
  },
  servers: [{ url: baseUrl }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  paths: {
    "/api/health": { get: { summary: "API server health check" } },
    "/api/health/db": { get: { summary: "MongoDB Atlas connectivity check" } },
    "/api/auth/register": { post: { summary: "Register a Buyer account" } },
    "/api/auth/register/seller": { post: { summary: "Register a Seller application (PENDING review)" } },
    "/api/auth/login": { post: { summary: "Login (ADMIN, SELLER, or BUYER)" } },
    "/api/products": { get: { summary: "List approved storefront products" }, post: { summary: "Create product (SELLER/ADMIN)" } },
    "/api/products/{id}/sustainability": { get: { summary: "Product sustainability & combined-shipping intelligence" } },
    "/api/ai/recommendations": { post: { summary: "AI gift recommendations (Gemini + fallback)" } },
    "/api/ai/gift-detective": { post: { summary: "Feature 1: AI Smart Gift Detective" } },
    "/api/ai/moods": { post: { summary: "Feature 3: AI Mood-Based Shopping" } },
    "/api/ai/assistant": { post: { summary: "Feature 5: AI Personal Shopper Assistant" } },
    "/api/ai/compatibility": { post: { summary: "Feature 7: AI Product Compatibility Checker" } },
    "/api/ai/emotion-score": { post: { summary: "Feature 9: AI Gift Emotion Score (0-100)" } },
    "/api/hampers": { get: { summary: "List buyer hampers" }, post: { summary: "Create/save hamper with 3D wrap & greeting card" } },
    "/api/customizations": { get: { summary: "Feature 8: List buyer 3D product customizations" }, post: { summary: "Save customized product design + image" } },
    "/api/rooms": { get: { summary: "Feature 4: List live collaborative rooms" }, post: { summary: "Create collaborative shopping room" } },
    "/api/scheduled-gifts": { get: { summary: "Feature 6: List scheduled future gift deliveries & reminders" }, post: { summary: "Schedule future surprise gift" } },
    "/api/negotiations": { get: { summary: "Feature 10: List price negotiations" }, post: { summary: "Submit buyer price offer" } },
    "/api/returns": { get: { summary: "Feature 12: List return/exchange requests" }, post: { summary: "Submit return request with AI categorization" } },
    "/api/memories": { get: { summary: "Feature 13: Digital Gift Memory Vault" }, post: { summary: "Create gift memory card" } },
    "/api/seller/ai/story": { post: { summary: "Feature 11: AI Product Story Generator" } },
    "/api/seller/growth-advisor": { get: { summary: "Feature 14: AI Seller Growth Advisor analytics" } },
    "/api/payments/razorpay/order": { post: { summary: "Create Razorpay payment order" } },
    "/api/payments/razorpay/verify": { post: { summary: "Verify Razorpay HMAC payment signature" } },
    "/api/payments/sandbox/complete": { post: { summary: "Sandbox/Test mode payment completion when gateway keys are absent" } },
    "/api/admin/sellers/pending": { get: { summary: "List pending seller registrations" } },
    "/api/admin/products/pending": { get: { summary: "List pending product submissions" } },
    "/api/admin/ai-activity": { get: { summary: "Monitor platform AI usage & logs" } }
  }
});

export const renderSwaggerHtml = (specUrl = "/api/docs.json") => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>EcoGifts API Docs (OpenAPI 3.0)</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({ url: "${specUrl}", dom_id: "#swagger-ui" });
    };
  </script>
</body>
</html>`;

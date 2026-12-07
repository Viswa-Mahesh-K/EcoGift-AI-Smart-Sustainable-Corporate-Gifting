import { useState } from "react";
import { Link } from "react-router-dom";
import recommendationService from "../services/recommendationService";

export default function Recommendations() {
  const [query, setQuery] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchRecommendations = async (event) => {
    event.preventDefault();
    const searchQuery = query.trim();

    if (!searchQuery) {
      setError("Enter what you are looking for.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);

    try {
      const data = await recommendationService.smartSearch(searchQuery);
      const results = Array.isArray(data)
        ? data
        : data?.products || data?.recommendations || data?.results;

      if (!Array.isArray(results)) {
        throw new Error("The recommendation service returned an unexpected response.");
      }

      setRecommendations(results);
    } catch (requestError) {
      setRecommendations([]);
      setError(
        requestError.message ||
          "Unable to load recommendations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="recommendations-page">
      <style>{`
        .recommendations-page {
          min-height: 70vh;
          padding: 35px 6%;
          background: #f8faf7;
          font-family: Arial, sans-serif;
        }
        .recommendations-page h1 { color: #205c3b; }
        .recommendations-form {
          display: flex;
          gap: 10px;
          max-width: 650px;
          margin: 22px 0;
        }
        .recommendations-form input {
          flex: 1;
          min-width: 0;
          padding: 13px;
          border: 1px solid #d5e1d7;
          border-radius: 8px;
        }
        .recommendations-form button {
          padding: 13px 18px;
          border: 0;
          border-radius: 8px;
          background: #23734a;
          color: white;
          cursor: pointer;
        }
        .recommendations-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 20px;
        }
        .recommendation-card {
          overflow: hidden;
          border: 1px solid #e5ebe5;
          border-radius: 12px;
          background: white;
        }
        .recommendation-card img {
          width: 100%;
          height: 175px;
          object-fit: cover;
          background: #edf3ed;
        }
        .recommendation-card div { padding: 16px; }
        .recommendation-card h2 {
          margin: 0 0 8px;
          color: #205c3b;
          font-size: 18px;
        }
        .recommendation-card p { color: #65756a; }
        .recommendation-card a {
          color: #23734a;
          font-weight: 700;
        }
        @media (max-width: 520px) {
          .recommendations-form { flex-direction: column; }
        }
      `}</style>

      <h1>AI Product Recommendations</h1>
      <p>Describe the occasion or gift you need to find matching products.</p>

      <form className="recommendations-form" onSubmit={searchRecommendations}>
        <input
          aria-label="Describe the gift you are looking for"
          placeholder="e.g. sustainable gifts for a team welcome kit"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Find recommendations"}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {searched && !loading && !error && recommendations.length === 0 && (
        <p>No recommendations found. Try a different description.</p>
      )}

      <section className="recommendations-grid" aria-live="polite">
        {recommendations.map((recommendation, index) => {
          const product = recommendation.product || recommendation;
          const id = product.id ?? recommendation.productId;
          const name = product.name || product.productName || `Product ${index + 1}`;

          return (
            <article
              className="recommendation-card"
              key={id ?? `${name}-${index}`}
            >
              <img
                src={product.image || "https://placehold.co/400x250?text=EcoGifts"}
                alt={name}
                loading="lazy"
              />
              <div>
                <h2>{name}</h2>
                {product.category && <p>{product.category}</p>}
                {product.price != null && (
                  <p>₹{Number(product.price).toLocaleString("en-IN")}</p>
                )}
                {(recommendation.reason || recommendation.explanation) && (
                  <p>{recommendation.reason || recommendation.explanation}</p>
                )}
                {id != null && (
                  <Link to={`/products/${id}`}>View product</Link>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

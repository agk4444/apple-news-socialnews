import React, { useEffect, useState, useRef, useCallback } from "react";
import NewsCard from "./NewsCard";
import { useLocation } from "react-router-dom";

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const BASE_URL = "https://socialnews.xyz/wp-json/wp/v2/posts?_embed";
const ARTICLES_PER_PAGE = 10;

function NewsList() {
  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const query = useQuery();
  const category = query.get("category");
  const search = query.get("search");

  const observerRef = useRef(null);
  const loadMoreRef = useRef(null);

  // Reset articles when filters change
  useEffect(() => {
    setArticles([]);
    setPage(1);
    setHasMore(true);
  }, [category, search]);

  const fetchArticles = useCallback(async () => {
    if (loading) return;
    
    setLoading(true);
    let url = `${BASE_URL}&per_page=${ARTICLES_PER_PAGE}&page=${page}`;
    if (category) url += `&categories=${category}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;

    try {
      const res = await fetch(url);
      if (!res.ok) {
        setHasMore(false);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setArticles(prev => [...prev, ...data]);
      setHasMore(data.length === ARTICLES_PER_PAGE);
    } catch (error) {
      console.error("Failed to fetch articles:", error);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [page, category, search, loading]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  // Setup Intersection Observer for infinite scroll
  useEffect(() => {
    if (loading || !hasMore) return;

    observerRef.current = new window.IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setPage(prev => prev + 1);
      }
    }, { rootMargin: "100px" });

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loading, hasMore]);

  return (
    <div className="news-list">
      {articles.map((article) => (
        <NewsCard
          key={article.id}
          article={article}
          link={`/article/${article.id}`}
        />
      ))}
      {loading && <p>Loading...</p>}
      {!loading && hasMore && (
        <div ref={loadMoreRef} style={{ height: "20px" }} />
      )}
      {!hasMore && <p style={{ textAlign: "center" }}>No more articles</p>}
    </div>
  );
}

export default NewsList;
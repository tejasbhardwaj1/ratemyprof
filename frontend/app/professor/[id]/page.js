"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";

function formatRelativeTime(dateString) {
  if (!dateString) return null;

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  const units = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];

  for (const [label, secondsInUnit] of units) {
    const value = Math.floor(diffSec / secondsInUnit);
    if (value >= 1) return `${value} ${label}${value > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

export default function ProfessorPage() {
  const [prof, setProf] = useState(null);
  const [rating, setRating] = useState("");
  const [comment, setComment] = useState("");
  const [reviews, setReviews] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState("");
  const [editComment, setEditComment] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [rowError, setRowError] = useState(null); // { id, message }
  const [rowBusy, setRowBusy] = useState(false);
  const params = useParams();
//
//    /professor/278fsbfsj
//


  useEffect(() => {
    // fetch professor
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/professors/${params.id}`)
    .then(res => res.json())
    .then(data => setProf(data))
    .catch(err => console.error(err));
  }, [params.id]);

  // Fetch reviews, sending the token (if signed in) so the server can mark is_mine.
  const loadReviews = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const headers = session?.access_token
      ? { Authorization: `Bearer ${session.access_token}` }
      : {};

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reviews/${params.id}`, { headers });
    const data = await res.json();
    setReviews(Array.isArray(data) ? data : []);
  }, [params.id]);

  // Load reviews once auth is known, and again whenever the signed-in user changes.
  useEffect(() => {
    if (authLoading) return;
    loadReviews().catch((err) => console.error(err));
  }, [authLoading, user?.id, loadReviews]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href },
    });

    if (error) {
      console.error(error);
      alert("Something went wrong signing in");
    }
  };

  const handleSubmit = async () => {

    if(isSubmitting) return;

    const numRating = Number(rating);

    if (isNaN(numRating) || numRating < 1 || numRating > 10) {
      alert("Rating must be between 1 and 10");
      return;
    }
    
    if (!comment.trim()) {
      alert("Comment cannot be empty");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          professor_id: params.id,
          rating: numRating,
          comment: comment.trim(),
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error || "Failed to submit review");
      }

      const data = await res.json();

      console.log(data);

      await loadReviews();

      alert("Review submitted ✅");

      setRating("");
      setComment("");
    } catch (err) {
      console.error(err);
      alert(err.message || "Something Went Wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const authedRequest = async (url, method, body) => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token ?? ""}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      throw new Error(errBody?.error || "Something went wrong");
    }
    return res.json().catch(() => null);
  };

  const startEdit = (rev) => {
    setEditingId(rev.id);
    setEditRating(String(rev.rating));
    setEditComment(rev.comment || "");
    setConfirmDeleteId(null);
    setRowError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setRowError(null);
  };

  const handleSaveEdit = async (id) => {
    if (rowBusy) return;

    const numRating = Number(editRating);
    if (isNaN(numRating) || numRating < 1 || numRating > 10) {
      setRowError({ id, message: "Rating must be between 1 and 10." });
      return;
    }
    if (!editComment.trim()) {
      setRowError({ id, message: "Comment cannot be empty." });
      return;
    }

    setRowBusy(true);
    setRowError(null);
    try {
      await authedRequest(`${process.env.NEXT_PUBLIC_API_URL}/reviews/${id}`, "PATCH", {
        rating: numRating,
        comment: editComment.trim(),
      });
      setEditingId(null);
      await loadReviews();
    } catch (err) {
      console.error(err);
      setRowError({ id, message: err.message });
    } finally {
      setRowBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (rowBusy) return;

    setRowBusy(true);
    setRowError(null);
    try {
      await authedRequest(`${process.env.NEXT_PUBLIC_API_URL}/reviews/${id}`, "DELETE");
      setConfirmDeleteId(null);
      await loadReviews();
    } catch (err) {
      console.error(err);
      setRowError({ id, message: err.message });
    } finally {
      setRowBusy(false);
    }
  };

  const smallButtonStyle = {
    padding: "6px 12px",
    borderRadius: "6px",
    cursor: rowBusy ? "not-allowed" : "pointer",
    opacity: rowBusy ? 0.6 : 1,
    marginRight: "8px",
  };

  if (!prof) return <p>Loading...</p>;

  const avgRating =
  reviews.length > 0
    ? (
        reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      ).toFixed(1)
    : "N/A";

  const isAuthorized =
    !authLoading && user?.email?.toLowerCase().endsWith("@flame.edu.in");

  return (
    <div style={{ padding: "40px", color: "white" }}>
      <Link
        href="/"
        style={{
          color: "white",
          textDecoration: "none",
          display: "inline-block",
          marginBottom: "20px",
        }}
      >
        ← Back
      </Link>

      <h1>{prof.name}</h1>
      <p>{prof.department}</p>
      <p>⭐ {avgRating}</p>

      <div style={{ marginTop: "30px" }}>
        <h3>Add Review</h3>

        {authLoading ? null : isAuthorized ? (
          <>
            <input
              type="number"
              placeholder="Rating (1-10)"
              min = "1"
              max = "10"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              style={{
                padding: "10px",
                marginBottom: "10px",
                width: "100%",
                borderRadius: "8px",
              }}
            />

            <textarea
              placeholder="Write your review..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              style={{
                padding: "10px",
                marginBottom: "10px",
                width: "100%",
                borderRadius: "8px",
              }}
            />

            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              style={{
                cursor: isSubmitting ? "not-allowed" : "pointer",
                padding: "10px 20px",
                borderRadius: "8px",
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </>
        ) : (
          <button
            onClick={handleGoogleSignIn}
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Sign in with your FLAME email to write a review
          </button>
        )}

      </div>

      <div style={{ marginTop: "40px" }}>
        <h3>Reviews</h3>

        {reviews.length === 0 ? (
          <p>No reviews yet</p>
        ) : (
          reviews.map((rev) => {
            const relativeTime = formatRelativeTime(rev.created_at);
            const isEditing = editingId === rev.id;
            const isConfirmingDelete = confirmDeleteId === rev.id;

            return (
              <div
                key={rev.id}
                style={{
                  border: "1px solid #333",
                  padding: "15px",
                  marginBottom: "10px",
                  borderRadius: "10px",
                }}
              >
                {isEditing ? (
                  <>
                    <input
                      type="number"
                      placeholder="Rating (1-10)"
                      min="1"
                      max="10"
                      value={editRating}
                      onChange={(e) => setEditRating(e.target.value)}
                      style={{
                        padding: "10px",
                        marginBottom: "10px",
                        width: "100%",
                        borderRadius: "8px",
                      }}
                    />
                    <textarea
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      style={{
                        padding: "10px",
                        marginBottom: "10px",
                        width: "100%",
                        borderRadius: "8px",
                      }}
                    />
                    <button
                      onClick={() => handleSaveEdit(rev.id)}
                      disabled={rowBusy}
                      style={smallButtonStyle}
                    >
                      {rowBusy ? "Saving..." : "Save"}
                    </button>
                    <button onClick={cancelEdit} disabled={rowBusy} style={smallButtonStyle}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <p>⭐ {rev.rating}</p>
                    <p style={{ fontSize: "12px", opacity: 0.7 }}>
                      {rev.reviewer_name || "FLAME student"}
                      {relativeTime ? ` · ${relativeTime}` : ""}
                    </p>
                    <p>{rev.comment}</p>

                    {rev.is_mine && (
                      <div style={{ marginTop: "10px" }}>
                        {isConfirmingDelete ? (
                          <>
                            <span style={{ marginRight: "10px" }}>Delete this review?</span>
                            <button
                              onClick={() => handleDelete(rev.id)}
                              disabled={rowBusy}
                              style={smallButtonStyle}
                            >
                              {rowBusy ? "Deleting..." : "Yes, delete"}
                            </button>
                            <button
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setRowError(null);
                              }}
                              disabled={rowBusy}
                              style={smallButtonStyle}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(rev)}
                              disabled={rowBusy}
                              style={smallButtonStyle}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setConfirmDeleteId(rev.id);
                                setEditingId(null);
                                setRowError(null);
                              }}
                              disabled={rowBusy}
                              style={smallButtonStyle}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </>
                )}

                {rowError?.id === rev.id && (
                  <p style={{ color: "#ff6b6b", fontSize: "13px", marginTop: "8px" }}>
                    {rowError.message}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const supabase = require('./supabaseClient');

console.log("STARTING SERVER...");

const app = express();

app.use(cors());
app.use(express.json());

/* GET ALL PROFESSORS */
app.get('/professors', async (req, res) => {
  console.log("HIT /professors");

  const { data: professors, error: profError } = await supabase
    .from('professors')
    .select('*');

  if (profError) {
    return res.status(500).json(profError);
  }

  const PAGE_SIZE = 1000;
  const stats = new Map(); // professor_id -> { sum, count }
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data: page, error: reviewError } = await supabase
      .from('simple_reviews')
      .select('professor_id, rating')
      .order('id')
      .range(from, to);

    if (reviewError) {
      return res.status(500).json({ error: reviewError });
    }

    for (const row of page) {
      if (!Number.isFinite(row.rating)) continue;
      const entry = stats.get(row.professor_id) || { sum: 0, count: 0 };
      entry.sum += row.rating;
      entry.count += 1;
      stats.set(row.professor_id, entry);
    }

    if (page.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  const result = professors.map((prof) => {
    const entry = stats.get(prof.id);
    const avg_rating = entry ? Math.round((entry.sum / entry.count) * 10) / 10 : null;
    const review_count = entry ? entry.count : 0;
    return { ...prof, avg_rating, review_count };
  });

  res.json(result);
});


/* GET SINGLE PROFESSOR BY ID */
app.get("/professors/:id", async (req, res) => {
  const { id } = req.params;

  console.log("HIT /professors/:id", id);

  const { data, error } = await supabase
    .from("professors")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.log("ERROR:", error);
    return res.status(500).json({ error });
  }

  res.json(data);
});

/* VERIFY SUPABASE SESSION + FLAME EMAIL */
function formatReviewerName(rawName) {
  const trimmed = (rawName || "").trim();
  if (!trimmed) return null;

  const parts = trimmed.split(/\s+/);
  const first = parts[0];
  const lastInitial = parts.length > 1 ? parts[parts.length - 1][0] : null;

  const formatted = lastInitial ? `${first} ${lastInitial}.` : first;
  return formatted.slice(0, 40);
}

async function requireFlameAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing or invalid token" });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    console.error("Auth check failed");
    return res.status(401).json({ error: "Missing or invalid token" });
  }

  const email = data.user.email?.toLowerCase() || "";
  if (!email.endsWith("@flame.edu.in")) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const googleIdentity = data.user.identities?.find((i) => i.provider === "google");
  const rawName =
    googleIdentity?.identity_data?.full_name ||
    googleIdentity?.identity_data?.name ||
    data.user.user_metadata?.full_name ||
    data.user.user_metadata?.name ||
    null;

  req.verifiedUser = {
    id: data.user.id,
    email: data.user.email,
    reviewerName: formatReviewerName(rawName),
  };
  next();
}

/* OPTIONAL AUTH: returns the verified user id, or null. Never fails the request. */
async function getOptionalUserId(req) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) return null;

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

function isValidRating(rating) {
  return typeof rating === "number" && Number.isFinite(rating) && rating >= 1 && rating <= 10;
}

/* Looks up a review's owner. Returns { status, error } on failure, or {} if the caller owns it. */
async function checkReviewOwnership(reviewId, userId, action) {
  const { data, error } = await supabase
    .from("simple_reviews")
    .select("user_id")
    .eq("id", reviewId)
    .maybeSingle();

  if (error) {
    // Malformed id (e.g. not a number) -> treat as not found
    if (error.code === "22P02") return { status: 404, error: "Review not found." };
    console.error("ERROR:", error);
    return { status: 500, error: "Something went wrong." };
  }
  if (!data) return { status: 404, error: "Review not found." };
  if (data.user_id !== userId) {
    return { status: 403, error: `You can only ${action} your own review.` };
  }
  return {};
}

/* ADD A REVIEW */
app.post("/reviews", requireFlameAuth, async (req, res) => {
  console.log("HIT POST /reviews");
  console.log("BODY:", req.body);

  const { professor_id, rating, comment } = req.body;

  if (!professor_id || !rating) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  if (!isValidRating(rating)) {
    return res.status(400).json({ error: "Rating must be between 1 and 10." });
  }

  const trimmedComment = typeof comment === "string" ? comment.trim() : "";
  if (!trimmedComment) {
    return res.status(400).json({ error: "Comment cannot be empty." });
  }

  const { data, error } = await supabase
    .from("simple_reviews")
    .insert([
      {
        professor_id,
        rating,
        comment: trimmedComment,
        user_id: req.verifiedUser.id,
        user_email: req.verifiedUser.email,
        reviewer_name: req.verifiedUser.reviewerName,
      },
    ]);

  if (error) {
    console.error("ERROR:", error);
    if (error.code === "23505") {
      return res.status(409).json({ error: "You've already reviewed this professor." });
    }
    return res.status(500).json({ error });
  }

  res.json({ message: "Review added", data });
});

/* GET REVIEWS FOR A PROFESSOR */
app.get("/reviews/:professor_id", async (req, res) => {
  const { professor_id } = req.params;

  console.log("HIT GET /reviews/:professor_id", professor_id);

  const currentUserId = await getOptionalUserId(req);

  const { data, error } = await supabase
    .from("simple_reviews")
    .select("id, professor_id, rating, comment, created_at, reviewer_name, user_id")
    .eq("professor_id", professor_id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("ERROR:", error);
    return res.status(500).json({ error });
  }

  // Strip user_id before sending; expose only whether the review belongs to the caller.
  const result = data.map(({ user_id, ...rest }) => ({
    ...rest,
    is_mine: !!currentUserId && user_id === currentUserId,
  }));

  res.json(result);
});

/* EDIT MY REVIEW (rating + comment only) */
app.patch("/reviews/:id", requireFlameAuth, async (req, res) => {
  const { id } = req.params;
  console.log("HIT PATCH /reviews/:id", id);

  const { rating, comment } = req.body || {};
  const trimmedComment = typeof comment === "string" ? comment.trim() : "";

  if (!isValidRating(rating)) {
    return res.status(400).json({ error: "Rating must be between 1 and 10." });
  }
  if (!trimmedComment) {
    return res.status(400).json({ error: "Comment cannot be empty." });
  }

  const ownership = await checkReviewOwnership(id, req.verifiedUser.id, "edit");
  if (ownership.status) {
    return res.status(ownership.status).json({ error: ownership.error });
  }

  const { data, error } = await supabase
    .from("simple_reviews")
    .update({ rating, comment: trimmedComment })
    .eq("id", id)
    .eq("user_id", req.verifiedUser.id)
    .select("id");

  if (error) {
    console.error("ERROR:", error);
    return res.status(500).json({ error: "Could not update review." });
  }
  if (!data || data.length === 0) {
    return res.status(404).json({ error: "Review not found." });
  }

  res.json({ message: "Review updated" });
});

/* DELETE MY REVIEW */
app.delete("/reviews/:id", requireFlameAuth, async (req, res) => {
  const { id } = req.params;
  console.log("HIT DELETE /reviews/:id", id);

  const ownership = await checkReviewOwnership(id, req.verifiedUser.id, "delete");
  if (ownership.status) {
    return res.status(ownership.status).json({ error: ownership.error });
  }

  const { data, error } = await supabase
    .from("simple_reviews")
    .delete()
    .eq("id", id)
    .eq("user_id", req.verifiedUser.id)
    .select("id");

  if (error) {
    console.error("ERROR:", error);
    return res.status(500).json({ error: "Could not delete review." });
  }
  if (!data || data.length === 0) {
    return res.status(404).json({ error: "Review not found." });
  }

  res.json({ message: "Review deleted" });
});



app.get("/", (req, res) => {
  res.send("Backend is running");
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
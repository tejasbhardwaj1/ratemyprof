"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

const MISSING_PROF_FORM_URL = "https://forms.gle/jJg5mZzj3BJvPWTNA";

export default function Home() {
  const [profs, setProfs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setSlowLoad(true), 4000);

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/professors`)
      .then((res) => res.json())
      .then((data) => {
        if (!Array.isArray(data)) {
          setError(true);
          return;
        }
        setProfs(data);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
      })
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });

    return () => clearTimeout(timer);
  }, []);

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

  const handleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href },
    });

    if (error) {
      console.error(error);
      alert("Something went wrong signing in");
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error(error);
      alert("Something went wrong signing out");
    }
  };


  const filtered = (Array.isArray(profs) ? profs : []).filter((prof) =>
    (prof.name?.toLowerCase() || "").includes(search.toLowerCase()) ||
    (prof.department?.toLowerCase() || "").includes(search.toLowerCase())
  ); 

  return (
    <div style={{ padding: "40px", fontFamily: "sans-serif", position: "relative" }}>
      <div
        style={{
          position: "absolute",
          top: "20px",
          right: "40px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        {authLoading ? null : user ? (
          <>
            <span>{user.email}</span>
            <button
              onClick={handleSignOut}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <button
            onClick={handleSignIn}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Sign in
          </button>
        )}
      </div>

      <h1 style={{ fontSize: "32px", marginBottom: "12px" }}>
        Find Your Professors
      </h1>

      <p style={{ opacity: 0.75, maxWidth: "640px", marginBottom: "20px", lineHeight: 1.5 }}>
        Honest reviews of FLAME professors, written by FLAME students under their own name.
        Sign in with your FLAME email to leave a review.
      </p>

      <input
        type="text"
        placeholder="Search professors..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          padding: "10px",
          marginBottom: "20px",
          width: "100%",
          borderRadius: "8px",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
          gap: "20px",
        }}
      >
        {loading ? (
          <div style={{ gridColumn: "1 / -1", textAlign: "center" }}>
            <p>Loading professors...</p>
            {slowLoad && (
              <p>The server may be waking up. This can take up to a minute the first time.</p>
            )}
          </div>
        ) : error ? (
          <p style={{ gridColumn: "1 / -1", textAlign: "center" }}>
            Couldn&apos;t load professors. Please refresh in a minute.
          </p>
        ) : filtered.length === 0 && search.trim() ? (
          <div
            style={{
              gridColumn: "1 / -1",
              textAlign: "center",
              padding: "40px 20px",
            }}
          >
            <h2 style={{ fontSize: "20px", marginBottom: "10px", wordBreak: "break-word" }}>
              No professor found for &quot;{search.trim()}&quot;
            </h2>
            <p style={{ opacity: 0.75, marginBottom: "20px" }}>
              Not on the list yet? Tell us who&apos;s missing and we&apos;ll add them.
            </p>
            <a
              href={MISSING_PROF_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                padding: "10px 20px",
                borderRadius: "8px",
                border: "1px solid #ddd",
                background: "#111",
                color: "white",
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              Request this professor
            </a>
          </div>
        ) : filtered.length === 0 ? (
          <p style={{ gridColumn: "1 / -1", textAlign: "center" }}>No professors found</p>
        ) : (
          filtered.map((prof) => (
          <Link href={`/professor/${prof.id}`} key={prof.id}>
            <div
              style={{
                border: "1px solid #ddd",
                padding: "20px",
                borderRadius: "12px",
                background: "#111",
                color: "white",
                cursor: "pointer"
              }}
            >
            <h2>{prof.name}</h2>
            <p>{prof.department}</p>
            {prof.avg_rating != null && <p>⭐ {prof.avg_rating.toFixed(1)}</p>}
          </div>
          </Link>
          ))
        )}
      </div>

      <footer style={{ marginTop: "40px", fontSize: "13px", opacity: 0.6, textAlign: "center" }}>
        <a
          href={MISSING_PROF_FORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: "inherit", textDecoration: "underline" }}
        >
          Missing a professor? Let us know
        </a>
        {" · "}
        <Link href="/privacy" style={{ color: "inherit", textDecoration: "underline" }}>
          Privacy
        </Link>
        {" · "}
        <Link href="/terms" style={{ color: "inherit", textDecoration: "underline" }}>
          Terms
        </Link>
      </footer>
    </div>
  );
}

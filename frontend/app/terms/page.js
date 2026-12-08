import Link from "next/link";

export const metadata = {
  title: "Terms — RateMyProf FLAME",
};

export default function TermsPage() {
  return (
    <div style={{ padding: "40px", color: "white", maxWidth: "720px", lineHeight: 1.6 }}>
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

      <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Terms</h1>
      <p style={{ opacity: 0.6, fontSize: "14px", marginBottom: "24px" }}>
        Last updated: December 2026
      </p>

      <p style={{ marginBottom: "24px" }}>
        RateMyProf is a student project, not an official FLAME University service. By using it
        or posting a review, you agree to these simple rules.
      </p>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Who can post</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>Only signed-in FLAME students (@flame.edu.in) can write reviews.</li>
        <li>You can review each professor once. You can edit or delete your review later.</li>
        <li>
          Reviews are shown with your name as &quot;First L.&quot;. There is no anonymous
          option.
        </li>
      </ul>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Review rules</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>Be honest. Only write about your own real experience.</li>
        <li>Stick to teaching, course content, grading and the classroom experience.</li>
        <li>No harassment, threats, hate speech or personal attacks.</li>
        <li>No private information about anyone.</li>
      </ul>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Removal</h2>
      <p>
        We may remove reviews that break these rules, or restrict access, at our discretion.
        You are responsible for what you post under your name.
      </p>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>No guarantees</h2>
      <p>
        Reviews are personal opinions from students. We do not verify them and the site is
        provided as is.
      </p>

      <p style={{ marginTop: "32px", opacity: 0.75 }}>
        For how we handle your data and how to reach us, see the{" "}
        <Link href="/privacy" style={{ color: "inherit", textDecoration: "underline" }}>
          Privacy page
        </Link>
        .
      </p>
    </div>
  );
}

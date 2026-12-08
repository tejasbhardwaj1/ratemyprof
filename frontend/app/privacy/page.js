import Link from "next/link";

export const metadata = {
  title: "Privacy — RateMyProf FLAME",
};

const CONTACT_EMAIL = "ratemyprof.flame@gmail.com";

export default function PrivacyPage() {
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

      <h1 style={{ fontSize: "28px", marginBottom: "8px" }}>Privacy</h1>
      <p style={{ opacity: 0.6, fontSize: "14px", marginBottom: "24px" }}>
        Last updated: December 2026
      </p>

      <p style={{ marginBottom: "24px" }}>
        RateMyProf is a student project for FLAME University students. This page explains, in
        plain words, what we collect and why.
      </p>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>What we collect</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>Your Google account email and name, when you sign in with Google.</li>
        <li>The reviews you write: your rating, your comment and when you posted it.</li>
      </ul>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Why we collect it</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>Your email lets us check that you are a FLAME student (@flame.edu.in).</li>
        <li>
          Your name lets us show who wrote a review, in the form &quot;First L.&quot;, so
          reviews come with accountability.
        </li>
        <li>Your email also lets us make sure you only review each professor once.</li>
      </ul>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>What other people can see</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>
          Reviews are public and show your first name and last initial, like &quot;Priya
          S.&quot;. There is no anonymous option.
        </li>
        <li>Your email is never shown publicly.</li>
        <li>We do not sell your data or use it for advertising.</li>
      </ul>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Where it is stored</h2>
      <p>
        Your data is stored with Supabase, the service that handles sign-in and our database.
      </p>

      <h2 style={{ fontSize: "20px", margin: "24px 0 8px" }}>Your control</h2>
      <ul style={{ paddingLeft: "20px" }}>
        <li>You can edit or delete your own reviews on the site at any time.</li>
        <li>
          To have your data deleted, including your account details, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} style={{ color: "inherit", textDecoration: "underline" }}>
            {CONTACT_EMAIL}
          </a>{" "}
          from your FLAME email address.
        </li>
      </ul>

      <p style={{ marginTop: "32px", opacity: 0.75 }}>
        See also the <Link href="/terms" style={{ color: "inherit", textDecoration: "underline" }}>Terms</Link>.
      </p>
    </div>
  );
}

import React, { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { googleAuthLogin } from "../api/client.js";

function decodeJwtPayload(token) {
  const base64Url = token.split(".")[1] || "";
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const json = decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return JSON.parse(json);
}

export default function LoginPage({ onLogin }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  async function handleGoogleSuccess(credentialResponse) {
    setError("");
    setLoading(true);
    try {
      const payload = decodeJwtPayload(credentialResponse.credential);
      const email = payload.email;
      const name = payload.name || email;
      const googleId = payload.sub;
      await googleAuthLogin({
        credential: credentialResponse.credential,
        email,
        name,
        googleId
      });
      onLogin({ userId: email, name, isGuest: false });
    } catch (err) {
      setError("Google sign-in failed. Please try again or continue as Guest.");
    } finally {
      setLoading(false);
    }
  }

  function handleGuestLogin() {
    onLogin({
      userId: "guest_" + Date.now(),
      name: "Guest",
      isGuest: true
    });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-extrabold text-white">IPL Fan Hub (MERN)</h1>
          <p className="text-xs text-slate-400">
            Mock Auction • Real-Time Match Arena • Season &amp; Playoffs • Predictions
          </p>
        </div>

        <div className="space-y-4">
          {hasGoogleClientId ? (
            <div className="flex flex-col items-center gap-2">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError("Google Sign-In was cancelled or failed.")}
                theme="filled_black"
                size="large"
                shape="pill"
                text="signin_with"
              />
              <p className="text-[11px] text-slate-400 text-center">
                Sign in with Google to save your season progress and predictions across sessions.
              </p>
            </div>
          ) : (
            <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-3 text-xs text-amber-200 text-center">
              Google Sign-In is unavailable (`VITE_GOOGLE_CLIENT_ID` not configured). You can continue as Guest.
            </div>
          )}

          {loading && (
            <p className="text-xs text-indigo-400 text-center">Signing you in...</p>
          )}
          {error && (
            <p className="text-xs text-rose-400 text-center">{error}</p>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="px-3 text-[11px] uppercase tracking-wider text-slate-500">or</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <button
            onClick={handleGuestLogin}
            disabled={loading}
            className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition cursor-pointer"
          >
            Continue as Guest
          </button>
          <p className="text-[11px] text-slate-500 text-center">
            Guest data is temporary and permanently deleted when you log out.
          </p>
        </div>
      </div>
    </div>
  );
}

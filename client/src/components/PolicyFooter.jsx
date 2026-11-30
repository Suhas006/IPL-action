import React, { useState } from "react";

const POLICIES = {
  about: {
    title: "About IPL Fan Hub",
    body: "IPL Fan Hub is a free, fan-made cricket simulation and utility app featuring a 10-team IPL season simulator, AI Mock Auction (2008–2026), Playing XI poster maker, IPL player quiz, and match predictions. No real-money betting or gambling is involved."
  },
  privacy: {
    title: "Privacy Policy",
    isPrivacy: true
  },
  terms: {
    title: "Terms & Disclaimer",
    body: "This app is an independent cricket fan project for entertainment and educational purposes only and is not affiliated with the BCCI or IPL. All match outcomes and auction simulations are for fun with zero real-money wagering."
  }
};

export default function PolicyFooter() {
  const [openKey, setOpenKey] = useState(null);
  const current = openKey ? POLICIES[openKey] : null;

  return (
    <>
      <footer className="border-t border-slate-800/80 pt-4 pb-2 text-center text-xs text-slate-400 flex flex-wrap items-center justify-center gap-4">
        <span>© {new Date().getFullYear()} IPL Fan Hub</span>
        <button onClick={() => setOpenKey("about")} className="hover:text-white underline cursor-pointer">About</button>
        <button onClick={() => setOpenKey("privacy")} className="hover:text-white underline cursor-pointer">Privacy Policy</button>
        <button onClick={() => setOpenKey("terms")} className="hover:text-white underline cursor-pointer">Terms &amp; Disclaimer</button>
      </footer>

      {current && (
        <div onClick={() => setOpenKey(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white">{current.title}</h3>
            {current.isPrivacy ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                We store only the optional username, season progress, and match predictions you submit. Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits. Users may opt out of personalized advertising by visiting{" "}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 underline"
                >
                  Google Ads Settings
                </a>
                .
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">{current.body}</p>
            )}
            <button onClick={() => setOpenKey(null)} className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

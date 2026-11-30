import React, { useEffect } from "react";

export default function AdBanner({ slotId }) {
  const client = import.meta.env.VITE_AD_CLIENT || "ca-pub-7769775678663763";
  const enabled = Boolean(client && slotId);

  useEffect(() => {
    if (!enabled) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {}
  }, [enabled, slotId]);

  if (!enabled) return null;

  return (
    <div className="w-full my-3 flex justify-center overflow-hidden rounded-xl bg-slate-900/40 p-1">
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%" }}
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

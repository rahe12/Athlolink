"use client";

import { useState } from "react";
import { Loader2, Play, Trash2, UploadCloud } from "lucide-react";

const ALLOWED = new Set(["video/mp4", "video/quicktime", "video/webm", "video/x-msvideo"]);

function readDuration(file) {
  return new Promise((resolve, reject) => {
    const media = document.createElement("video");
    const url = URL.createObjectURL(file);
    media.preload = "metadata";
    media.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Math.round(media.duration)); };
    media.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read this video's duration.")); };
    media.src = url;
  });
}

export default function VideoLibraryPanel({ videos = [], theme, onRefresh }) {
  const dark = theme === "dark";
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editTitles, setEditTitles] = useState({});
  const text = dark ? "text-white" : "text-[#0A1A0A]";
  const muted = dark ? "text-white/55" : "text-black/55";
  const card = dark ? "bg-white/[0.03] border-white/10" : "bg-black/[0.02] border-black/10";
  const input = dark ? "bg-white/5 border-white/10 text-white" : "bg-white border-black/10 text-black";

  const upload = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (!file || !ALLOWED.has(file.type)) throw new Error("Choose an MP4, MOV, WebM, or AVI video.");
      if (file.size > 250 * 1024 * 1024) throw new Error("Video files must be 250 MB or smaller.");
      const durationSeconds = await readDuration(file);
      if (durationSeconds < 10 || durationSeconds > 300) throw new Error("Videos must be between 10 seconds and 5 minutes.");
      const signedResponse = await fetch("/api/videos/upload-url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoType: "intro", fileName: file.name, contentType: file.type }),
      });
      const signed = await signedResponse.json();
      if (!signedResponse.ok) throw new Error(signed.error || "Could not prepare video upload.");
      const uploaded = await fetch(signed.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!uploaded.ok) throw new Error("Video upload failed. Check storage CORS settings and try again.");
      const savedResponse = await fetch("/api/videos/confirm", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoType: "intro", title: title.trim() || file.name.replace(/\.[^.]+$/, ""), videoUrlHls: signed.publicUrl, durationSeconds }),
      });
      const saved = await savedResponse.json();
      if (!savedResponse.ok) throw new Error(saved.error || "Upload completed but the video record could not be saved.");
      setFile(null); setTitle(""); setNotice("Video added to your profile."); await onRefresh?.();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const saveTitle = async (video) => {
    const nextTitle = (editTitles[video.intro_video_id] ?? video.title).trim();
    if (!nextTitle) return setError("Video title cannot be empty.");
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/videos/${video.intro_video_id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: nextTitle }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update title.");
      await onRefresh?.();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const remove = async (video) => {
    if (!window.confirm(`Delete “${video.title}” from your athlete profile?`)) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/videos/${video.intro_video_id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete video.");
      setNotice("Video removed from your profile."); await onRefresh?.();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return <section className={`rounded-3xl border p-5 sm:p-7 ${card}`}>
    <div className="mb-5"><h3 className={`text-base font-black ${text}`}>Highlight video library</h3><p className={`mt-1 text-xs ${muted}`}>Upload, rename, play, and remove videos on your athlete profile.</p></div>
    <form onSubmit={upload} className={`mb-6 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 ${card}`}>
      <label className={`text-xs font-bold ${text}`}>Video title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="Game highlights, season 2026" className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm ${input}`} /></label>
      <label className={`text-xs font-bold ${text}`}>Video (10 sec–5 min; max 250 MB)<input type="file" accept="video/mp4,video/quicktime,video/webm,video/x-msvideo" required onChange={(e) => setFile(e.target.files?.[0] || null)} className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-xs ${input}`} /></label>
      <div className="sm:col-span-2"><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2.5 text-xs font-black text-black disabled:opacity-50"><UploadCloud size={15} />Upload video</button></div>
    </form>
    {notice && <p role="status" className="mb-3 text-xs text-[#1DB954]">{notice}</p>}{error && <p role="alert" className="mb-3 text-xs text-red-400">{error}</p>}
    {videos.length ? <div className="grid gap-4 md:grid-cols-2">{videos.map((video) => <article key={video.intro_video_id} className={`overflow-hidden rounded-2xl border ${card}`}>
      <video controls preload="metadata" poster={video.thumbnail_url || undefined} className="aspect-video w-full bg-black" src={video.video_url_hls}>Your browser cannot play this video.</video>
      <div className="space-y-3 p-4">
        <div className="flex gap-2"><input aria-label="Video title" value={editTitles[video.intro_video_id] ?? video.title} onChange={(e) => setEditTitles((current) => ({ ...current, [video.intro_video_id]: e.target.value }))} maxLength={160} className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-xs font-bold ${input}`} /><button disabled={busy || (editTitles[video.intro_video_id] ?? video.title) === video.title} type="button" onClick={() => saveTitle(video)} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-[#1DB954] disabled:opacity-40">Save</button></div>
        <div className="flex items-center justify-between"><span className={`inline-flex items-center gap-1 text-[11px] ${muted}`}><Play size={12} />{Math.floor((video.duration_seconds || 0) / 60)}:{String((video.duration_seconds || 0) % 60).padStart(2, "0")}</span><button type="button" disabled={busy} onClick={() => remove(video)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-400 hover:bg-red-400/10"><Trash2 size={13} />Delete</button></div>
      </div>
    </article>)}</div> : <p className={`rounded-xl border border-dashed p-6 text-center text-xs ${muted}`}>No highlight videos uploaded yet.</p>}
    {busy && <Loader2 aria-label="Saving" className="mt-3 animate-spin text-[#1DB954]" size={16} />}
  </section>;
}

"use client";

import { useState } from "react";

export function ContactForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.value,
          topic: form.topic.value,
          message: form.message.value,
        }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (response.ok && data?.ok) {
        setStatus("Message stored. You will get a reply on the next working day.");
        form.reset();
      } else {
        setStatus(data?.error ? `Could not store the message: ${data.error}` : "Could not store the message. Please try again.");
      }
    } catch {
      setStatus("Could not reach the message store. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ss-form contact-form" data-shipsite-contact onSubmit={submit}>
      <div className="ss-field">
        <label htmlFor="contact-email">Your email</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </div>
      <div className="ss-field">
        <label htmlFor="contact-topic">Topic</label>
        <select id="contact-topic" name="topic" defaultValue="result">
          <option value="result">A result that looks wrong</option>
          <option value="billing">Plans and billing</option>
          <option value="privacy">Privacy or deletion</option>
          <option value="other">Something else</option>
        </select>
      </div>
      <div className="ss-field">
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" rows={6} required placeholder="Say the file type, what the report showed, and what you expected." />
      </div>
      <button className="ss-primary" type="submit" disabled={busy} aria-busy={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
      <p className="ss-form-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}

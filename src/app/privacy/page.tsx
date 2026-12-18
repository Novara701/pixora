import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="editorial-shell py-12">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-4xl font-semibold tracking-tight">Privacy notes</h1>
        <p>Pixora stores account details and creation history on the host. Your saved creations are listed in your account. Files can be accessible to anyone who has their media link.</p>
        <p>Pixora stores reference uploads on the host. Free photo motion cards are rendered locally. Text-to-image and optional provider-based renders send prompts and any required reference media to the selected provider for processing.</p>
        <p>Removing a result from My creations removes its library entry. Previously downloaded copies and copies retained by a provider follow their own storage and retention rules.</p>
        <Link href="/#faq" className="editorial-link">Back to frequently asked questions</Link>
      </div>
    </main>
  );
}

import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="editorial-shell py-12">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-4xl font-semibold tracking-tight">Terms of use</h1>
        <p>Upload photos and other material you have permission to use. Review generated results before publishing, and check the terms of the provider or model you select for restrictions on its use.</p>
        <p>Free generation is subject to provider availability and rate limits. Optional paid models can use credits with the connected provider. Review the cost shown in Studio and the provider’s account before generating.</p>
        <Link href="/privacy" className="editorial-link">Read the privacy notes</Link>
      </div>
    </main>
  );
}

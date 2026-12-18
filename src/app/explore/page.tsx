import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function StudioGuide() {
  return (
    <main className="editorial-shell motion-guide">
      <h1>Studio guide</h1>
      <div className="motion-modes">
        <article className="motion-guide-card">
          <h2>Basic images</h2>
          <p>Describe a subject, setting and visual style. Sana renders from text up to 768 pixels on the longest side. Images carry the provider watermark, and the free service limits each network to one render every 45 seconds.</p>
          <Link href="/generate?mode=image" className="editorial-link">Create an image <ArrowUpRight size={17} /></Link>
        </article>
        <article className="motion-guide-card">
          <h2>Basic videos</h2>
          <p>Write a short caption and choose landscape or portrait. Pixora turns the caption into a four-second MP4 with animated color and type. Use the motion card for titles and simple graphics.</p>
          <Link href="/generate?mode=video" className="editorial-link">Create a motion card <ArrowUpRight size={17} /></Link>
        </article>
      </div>
    </main>
  );
}

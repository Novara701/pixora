import Link from "next/link";
import { Aperture, ArrowDown, ArrowRight, ArrowUpRight, Film, ImageIcon } from "lucide-react";
import { PromptComposer } from "@/components/prompt-composer";
import { MotionStage } from "@/components/motion-stage";

const questions = [
  ["What can I make for free?", "Sana images and basic motion cards cost zero Pixora credits. The free image service allows one render per network IP every 45 seconds. Optional scene-video and premium image providers require their own account or usage credits, plus any Pixora cost shown in the studio."],
  ["How large are the images?", "Free images are capped at 768 pixels along the longest edge. A square can be up to 768 × 768, and a wide or tall image scales the shorter edge to preserve its shape. Free images carry the provider’s watermark."],
  ["How long is a motion card?", "Four seconds. Pixora exports a landscape or portrait MP4 with animated color and type, or a gentle camera push over an uploaded photo. Scene-video models, when connected, have their own durations and costs."],
  ["Can I download the result?", "Yes. Open the result in Studio or My creations and choose Download to save your image or MP4."],
] as const;

const steps = [
  ["Write your idea", "Describe a scene for an image, or enter a short caption for a motion card."],
  ["Choose your settings", "Open Studio, select your aspect ratio and available model, then generate."],
  ["Save the result", "Preview the output in your results and download it when you’re happy."],
] as const;

export default function Home() {
  return (
    <main className="landing">
      <section className="landing-hero" aria-labelledby="hero-heading">
        <div className="landing-shell landing-hero-layout">
          <div className="landing-hero-copy">
            <p className="landing-kicker">
              <span className="landing-aperture" aria-hidden="true"><Aperture size={21} /><i /></span>
              Image &amp; motion studio
            </p>
            <h1 id="hero-heading"><span>Your</span>{" "}<span>imagination,</span>{" "}<em>brought to life.</em></h1>
            <p className="landing-intro">Generate striking images and captivating videos in one creative studio. Whether you’re building a brand, telling a story, or exploring a new idea, turn your vision into visuals worth sharing.</p>
            <div className="landing-actions">
              <Link href="#create" className="landing-primary">Start creating <ArrowRight size={19} aria-hidden="true" /></Link>
              <Link href="/explore" className="landing-secondary">Studio guide <ArrowUpRight size={17} /></Link>
            </div>
          </div>
          <div className="landing-stage-group">
            <MotionStage />
            <div className="landing-prompt-links" aria-label="Try a starting prompt">
              <Link href="/generate?mode=image&prompt=A%20greenhouse%20at%20midnight%2C%20rain%20on%20glass%2C%20soft%20blue%20light">
                <ImageIcon size={15} /> Midnight greenhouse <ArrowUpRight size={14} />
              </Link>
              <Link href="/generate?mode=video&prompt=After%20the%20blue%20hour">
                <Film size={15} /> After the blue hour <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
        <a href="#create" className="landing-scroll" aria-label="Scroll to the prompt composer"><ArrowDown size={19} /></a>
      </section>

      <section className="landing-shell landing-create" id="create" aria-labelledby="create-heading">
        <div className="landing-create-heading">
          <h2 id="create-heading">Make something <em>of your own.</em></h2>
          <p>Start with a scene you can picture or a line you want to bring to life.</p>
        </div>
        <div className="landing-workbench"><PromptComposer /></div>
        <div className="landing-formats">
          <Link href="/generate?mode=image" className="landing-format">
            <ImageIcon size={22} aria-hidden="true" />
            <span><strong>Text to image</strong><small>Free Sana rendering, up to 768 px.</small></span>
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
          <Link href="/generate?mode=video" className="landing-format">
            <Film size={22} aria-hidden="true" />
            <span><strong>Motion cards</strong><small>Four-second MP4s with animated color and type.</small></span>
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="landing-shell landing-section" id="how-it-works" aria-labelledby="steps-heading">
        <h2 id="steps-heading">How it works</h2>
        <ol className="landing-steps">
          {steps.map(([title, description]) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
        </ol>
      </section>

      <section className="landing-shell landing-section landing-faq" id="faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading">FAQ</h2>
        {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        <details>
          <summary>What happens to uploaded photos?</summary>
          <p>Pixora saves reference photos on the host. Photo motion is rendered there, and optional provider-based edits can send your photo to the selected provider. See the <Link href="/privacy">privacy notes</Link> before uploading sensitive files.</p>
        </details>
      </section>

      <footer className="landing-shell landing-footer">
        <Link href="/" className="flex items-center gap-2 font-semibold"><Aperture size={19} /> Pixora</Link>
        <nav aria-label="Footer">
          <Link href="/explore" className="landing-secondary">Help</Link>
          <Link href="/privacy" className="landing-secondary">Privacy</Link>
          <Link href="/terms" className="landing-secondary">Terms</Link>
        </nav>
      </footer>
    </main>
  );
}

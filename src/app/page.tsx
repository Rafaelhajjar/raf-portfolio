"use client";
import { useEffect, useRef, useState } from "react";

const ASCII_CHARS = ["·", "░", "▒", "∙", "○", "+", "~", "-", "×", "▪", "◦", "∘", "⌁", "⊹", "✦", "⋅", "∴", "∵", "⁂", "※", "⊂", "⊃", "∩", "∪", "≈", "≠", "∞", "∂", "∑", "∏"];

const RADIUS = 9; // collision radius per particle
const NUM = 600;
const MAX_SPEED = 0.6;

function AsciiBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    type Particle = {
      x: number; y: number;
      vx: number; vy: number;
      char: string;
      opacity: number;
      size: number;
    };

    let particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const init = () => {
      particles = Array.from({ length: NUM }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        char: ASCII_CHARS[Math.floor(Math.random() * ASCII_CHARS.length)],
        opacity: 0.10 + Math.random() * 0.13,
        size: 9 + Math.floor(Math.random() * 7),
      }));
    };
    init();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Random walk nudge + move
      for (const p of particles) {
        p.vx += (Math.random() - 0.5) * 0.04;
        p.vy += (Math.random() - 0.5) * 0.04;
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > MAX_SPEED) { p.vx *= MAX_SPEED / speed; p.vy *= MAX_SPEED / speed; }
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -20) p.x = canvas.width + 20;
        if (p.x > canvas.width + 20) p.x = -20;
        if (p.y < -20) p.y = canvas.height + 20;
        if (p.y > canvas.height + 20) p.y = -20;
      }

      // Collision detection (elastic, equal mass → swap velocity along normal)
      const diameter = RADIUS * 2;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < diameter * diameter && distSq > 0) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist, ny = dy / dist;
            // Relative velocity along normal
            const dvn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (dvn > 0) { // only resolve if approaching
              a.vx -= dvn * nx; a.vy -= dvn * ny;
              b.vx += dvn * nx; b.vy += dvn * ny;
              // Separate overlapping particles
              const overlap = (diameter - dist) / 2;
              a.x -= overlap * nx; a.y -= overlap * ny;
              b.x += overlap * nx; b.y += overlap * ny;
            }
          }
        }
      }

      // Draw
      for (const p of particles) {
        ctx.globalAlpha = p.opacity;
        ctx.font = `${p.size}px monospace`;
        ctx.fillStyle = "#7c6f5f";
        ctx.fillText(p.char, p.x, p.y);
      }

      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

// Helper to get age in years (with decimals)
function getAge() {
  // Paris time is CET/CEST, but for simplicity, use UTC+1 (CET) and adjust for DST if needed
  // 2005-02-10T10:00:00Z is 11:00 Paris time (CET, UTC+1)
  const birth = new Date(Date.UTC(2005, 1, 10, 10, 0, 0));
  const now = new Date();
  const diff = now.getTime() - birth.getTime();
  const years = diff / (1000 * 60 * 60 * 24 * 365.2425); // average year length
  return years;
}

function AgeCounter() {
  // The current time is only known reliably in the browser. Starting empty keeps
  // the server and client renders identical, then the animation fills it in.
  const [age, setAge] = useState<number | null>(null);
  const raf = useRef<number | undefined>(undefined);
  const lifeExpectancy = 85;

  useEffect(() => {
    const update = () => {
      setAge(getAge());
      raf.current = requestAnimationFrame(update);
    };
    raf.current = requestAnimationFrame(update);
    return () => {
      if (raf.current !== undefined) {
        cancelAnimationFrame(raf.current);
      }
    };
  }, []);

  const currentAge = age ?? 0;
  const progress = (currentAge / lifeExpectancy) * 100;
  const barLength = 25;
  const filledLength = Math.floor((currentAge / lifeExpectancy) * barLength);
  const progressBar = "█".repeat(filledLength) + "░".repeat(barLength - filledLength);

  return (
    <span style={{ fontVariantNumeric: "tabular-nums", fontFamily: "monospace" }}>
      {age === null ? "Loading…" : age.toFixed(8)} / {lifeExpectancy} yrs [{progressBar}] {progress.toFixed(2)}%
    </span>
  );
}

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode, defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: 28, width: "100%" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          background: "none",
          border: "none",
          fontWeight: 700,
          fontSize: 18,
          cursor: "pointer",
          padding: 0,
          marginBottom: 0,
          display: "block",
          color: "#3a3631",
          textAlign: "left",
          outline: "none",
          lineHeight: 1.5,
        }}
        aria-expanded={open}
      >
        <span style={{ marginRight: 10, fontSize: 16 }}>{open ? "▼" : "►"}</span>
        [{title}]
      </button>
      {open && (
        <div style={{ fontSize: 14, color: "#4d4740", marginTop: 10, marginLeft: 28, fontWeight: 400, lineHeight: 1.6 }}>
          {children}
        </div>
      )}
    </div>
  );
}

const ListItem = ({ children, style }: { children: React.ReactNode, style?: React.CSSProperties }) => (
  <li style={{ marginBottom: "0.5em", ...style }}>{children}</li>
);

const Strong = ({ children }: { children: React.ReactNode }) => (
  <strong style={{ fontWeight: 600 }}>{children}</strong>
);

const writings = [
  {
    title: "What is inference cost? A complete business guide",
    href: "https://ramp.com/blog/what-is-inference-cost",
  },
  {
    title: "What drives unexpected AI token cost for businesses?",
    href: "https://ramp.com/blog/what-drives-ai-token-cost-increases",
  },
  {
    title: "How much do AI tokens cost businesses?",
    href: "https://ramp.com/blog/ai-token-cost-for-businesses",
  },
  {
    title: "How to reduce AI token costs",
    href: "https://ramp.com/blog/how-to-reduce-ai-token-costs",
  },
];

const featuredProjects = [
  {
    title: "KV-Cache Handoff Between Language Models",
    href: "https://github.com/Rafaelhajjar/cis6200-kv-cache-handoff",
    description: "Penn CIS 6200 research on passing a document’s KV cache between models for question answering.",
  },
  {
    title: "LocalAudio",
    href: "https://github.com/Rafaelhajjar/local-audio",
    description: "Native macOS app for offline recording, transcription, and speaker matching. Development preview.",
  },
  {
    title: "When Replay Increases Forgetting",
    href: "https://github.com/Rafaelhajjar/research-harmful-replay",
    description: "Continual learning study reproducing harmful replay in a toy setting across 32 numerical checks.",
  },
  {
    title: "Personalized Glucose Forecasting with CGMacros",
    href: "https://github.com/Rafaelhajjar/cgmacros-glucose-forecasting",
    description: "Validation study comparing shared and personalized models for 60-minute glucose forecasts.",
  },
];

const citations = [
  {
    title: "Agent Economics (The Agents Season, Episode 10)",
    publication: "Linear Digressions",
    href: "https://lineardigressions.substack.com/p/agent-economics-the-agents-season",
  },
  {
    title: "Where the AI Money Goes",
    publication: "The Backbone",
    href: "https://www.thebackbone.ai/en/writing/where-the-ai-money-goes",
  },
  {
    title: "Anthropic beats OpenAI on business adoption",
    publication: "Ramp Economics Lab",
    href: "https://ramp.com/data/ai-index-may-2026",
  },
  {
    title: "A New Look at AI’s Impact on Jobs: Firm-Level AI Spending and Workforce Adjustment",
    publication: "Ramp Economics Lab",
    href: "https://ramp.com/data/ai-jobs-impact/paper",
  },
];

function PublicationList({ entries }: { entries: { title: string; href: string; publication?: string }[] }) {
  return (
    <ul style={{ listStyle: "none", paddingLeft: 0 }}>
      {entries.map(({ title, href, publication }) => (
        <ListItem key={href}>
          <Strong>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
            >
              {title}
            </a>
          </Strong>
          {publication && ` | ${publication}`}
        </ListItem>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <div
      style={{
        minHeight: "100vh",
        minWidth: "100vw",
        background: "#f7f3ee",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        fontFamily: "monospace, 'Fira Mono', 'Menlo', 'Consolas', 'Liberation Mono', 'Courier New', monospace",
        color: "#2d2926",
        fontSize: 15,
      }}
    >
      <AsciiBackground />
      <main style={{ position: "relative", zIndex: 1, maxWidth: 1100, width: "100%", padding: "48px 24px 32px 24px", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <h1 style={{ fontWeight: 700, fontSize: 22, marginBottom: 6, color: "#3a3631", letterSpacing: "-0.5px", textAlign: "left", lineHeight: 1.2 }}>
          Rafael Hajjar
        </h1>
        <div style={{ fontSize: 14, marginBottom: 12, color: "#5a5247", textAlign: "left" }}>
          <AgeCounter />
        </div>
        <div style={{ fontSize: 15, marginBottom: 32, color: "#6d655c", textAlign: "left", maxWidth: 700, fontStyle: "italic", lineHeight: 1.6 }}>
          &ldquo;He not busy being born is busy dying&rdquo;
        </div>

        <Section title="About" defaultOpen={true}>
          <p>Born in Paris and raised in London, now pursuing my studies in Philadelphia.</p>
          <p>Native in English, French, and Arabic; intermediate Spanish and Portuguese.</p>
          <p>Interests: AI/ML, Algorithmic Trading, Biomimetics, Robotics, Mathematical modeling, Entrepreneurship.</p>
        </Section>

        <Section title="Education">
          <ul style={{ listStyle: "none", paddingLeft: 0}}>
            <ListItem><Strong>University of Pennsylvania</Strong> | Philadelphia, PA</ListItem>
            <ListItem>Bachelor of Science in Engineering in Artifical Intelligence (Expected 2027)</ListItem>
            <ListItem>Masters of Science in Engineering in Robotics (Expected 2027)</ListItem>
            <ListItem><Strong>Latymer Upper School</Strong> | London, England</ListItem>
            <ListItem>A-Levels: 3 A*, 1 A | GCSEs: eleven 9s, two 8s | SAT: 1560 </ListItem>
          </ul>
        </Section>

        <Section title="Experience">
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
            <ListItem><Strong>Applied AI Intern</Strong> | Ramp (May 2026 – August 2026)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Building the future of agentic finance.</ListItem>
            <ListItem><Strong>Economics Intern</Strong> | Ramp (January 2026 – April 2026)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Building econometrics models for public research and for the ramp product.</ListItem>
            <ListItem><Strong>Quantitative Research Intern</Strong> | Point72 (June 2025 – August 2025)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Build machine learning models to predict stock market trends.</ListItem>
            <ListItem><Strong>Associate Consultant Intern: Advanced Analytics</Strong> | Bain & Company (June 2024 – August 2024)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Due diligence, CLV Models, and RAG Chatbots.</ListItem>
            <ListItem><Strong>Data Science and Machine Learning Intern</Strong> | Danone (May 2023 – July 2023)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Optimized pricing for 3,000+ SKUs using ML models.</ListItem>
            <ListItem><Strong>Research Intern</Strong> | MIT Biomimetic Robotics (May 2022 – July 2022)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Designed Python-based simulations for artificial tendon deformation.</ListItem>
            <ListItem><Strong>Founder of Future Skills Program</Strong> | Jusoor (January 2020 – Present)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Teaching 200+ refugees math, computer science, and robotics.</ListItem>
            <ListItem><Strong>President, Penn Autonomous Racing Club</Strong> | University of Pennsylvania (September 2023 – Present)</ListItem>
            <ListItem style={{ marginLeft: "1em" }}>Leading autonomous racing club, guiding 20+ students.</ListItem>
          </ul>
        </Section>

        <Section title="Projects">
           <ul style={{ listStyle: "none", paddingLeft: 0 }}>
           {featuredProjects.map(({ title, href, description }) => (
             <ListItem key={href}>
               <Strong>
                 <a
                   href={href}
                   target="_blank"
                   rel="noopener noreferrer"
                   style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
                 >
                   {title}
                 </a>
               </Strong> | {description}
             </ListItem>
           ))}
           <ListItem>
             <Strong>
               <a 
                 href="https://github.com/Rafaelhajjar/3D-Hand-Pose-Estimation" 
                 target="_blank"
                 rel="noopener noreferrer"
                 style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
               >
                 3D Hand Pose Estimation
               </a>
             </Strong> | Independent undergraduate research Upenn (2024)
           </ListItem>
           <ListItem>
             <Strong>
               <a 
                 href="https://github.com/Rafaelhajjar/Neural-Architectures-for-Financial-Prediction" 
                 target="_blank"
                 rel="noopener noreferrer"
                 style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
               >
                 Neural Architectures for Financial Prediction
               </a>
             </Strong> | Independent undergraduate research Upenn (2025)
           </ListItem>
           <ListItem>
             <Strong>
               <a 
                 href="/case-studies/nerf-deformation" 
                 style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
               >
                 Deformations in Neural Radiance Fields
               </a>
             </Strong> | Independent undergraduate research Upenn (2025)
           </ListItem>
           <ListItem>
             <Strong>
               <a 
                 href="/case-studies/uk-home-improvement" 
                 style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
               >
                 UK Home Improvement Industry Analysis
               </a>
             </Strong> | Point 72 Case Study (2024)
           </ListItem>
            <ListItem>
              <Strong>
                <a 
                  href="https://github.com/Rafaelhajjar/Overlayed-Words-Detection" 
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
                >
                  Overlapped handwriting recognition
                </a>
              </Strong> | Independent undergraduate research Upenn (2024)
            </ListItem>
            <ListItem>
              <Strong>
                <a 
                  href="https://github.com/Rafaelhajjar/Hydration-via-urine-picture-app" 
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
                >
                  Hydration Tracking via Urine Analysis (iOS App)
                </a>
              </Strong> | Independent project (2024)
            </ListItem>
            <ListItem>
              <Strong>
                <a 
                  href="https://github.com/Rafaelhajjar/Sudoku-CNN-Solver" 
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
                >
                  Sudoku CNN Solver
                </a>
              </Strong> | Deep learning approach to puzzle solving (2024)
            </ListItem>
            <ListItem><Strong>Racing line optimization around banked corners (ML)</Strong> | Research with Dr Sung Upenn (2024)</ListItem>
            <ListItem><Strong>Self navigating model airplanes</Strong> | Research with Dr Frey and Dr Talebinejad at MIT (2023)</ListItem>
            <ListItem>
              <Strong>
                <a 
                  href="https://biomimetics.mit.edu/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#3a3631", textDecoration: "underline", textDecorationColor: "#7c6f5f" }}
                >
                  Artificial tendon deformation analysis for use on Cheetah robot
                </a>
              </Strong> | Research with MIT Biomimetic laboratory (2022)
            </ListItem>
          </ul>
        </Section>

        <Section title="Awards">
          <ul style={{ listStyle: "none", paddingLeft: 0 }}>
          <ListItem>Cubist Hackathon Finalist | Cubist/Point72 (2025)</ListItem>
            <ListItem>United Kingdom Mathematical Olympiad Round 2 | UKMT (2019-2022)</ListItem>
            <ListItem>Physics Olympiad Top Gold (Top 0.1%) | BPhO (2022)</ListItem>
          </ul>
        </Section>

        <Section title="Writing">
          <PublicationList entries={writings} />
        </Section>

        <Section title="Citations">
          <PublicationList entries={citations} />
        </Section>

        <Section title="What I'm reading">
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 8, color: "#3a3631" }}>📚 Interesting Reads</div>
            <ul style={{ listStyle: "none", paddingLeft: 0 }}>
              <ListItem><em>Moonwalking with Einstein</em> by Joshua Foer</ListItem>
            </ul>
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 8, color: "#3a3631" }}>📄 Papers I am getting inspired by</div>
            <ul style={{ listStyle: "none", paddingLeft: 0 }}>
              <ListItem>
                <a 
                  href="https://arxiv.org/abs/2511.15038" 
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#7c6f5f", textDecoration: "underline" }}
                >
                  Aligning Generative Music AI with Human Preferences
                </a> | Herremans & Roy (2025)
              </ListItem>
              <ListItem>
                <a 
                  href="https://academic.oup.com/ectj/article/21/1/C1/5056401"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#7c6f5f", textDecoration: "underline" }}
                >
                  Double/Debiased Machine Learning for Treatment and Structural Parameters
                </a> | Chernozhukov et al. (2018)
              </ListItem>
            </ul>
          </div>
        </Section>

        <Section title="Contact">
          <p>Email: <a href="mailto:rhajjar@seas.upenn.edu" style={{ color: "#7c6f5f", textDecoration: "underline" }}>rhajjar@seas.upenn.edu</a></p>
        </Section>

        <div style={{ marginTop: 36, fontSize: 14, textAlign: "left" }}>
          <a
            href="https://linkedin.com/in/rafael-hajjar"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              marginRight: 20,
              color: "#7c6f5f",
              textDecoration: "none",
              fontWeight: 600,
              transition: "color 0.2s",
            }}
            onMouseOver={e => (e.currentTarget.style.color = '#bfae99')}
            onMouseOut={e => (e.currentTarget.style.color = '#7c6f5f')}
          >
            LinkedIn
          </a>
          <a
            href="https://github.com/Rafaelhajjar"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              marginRight: 20,
              color: "#7c6f5f",
              textDecoration: "none",
              fontWeight: 600,
              transition: "color 0.2s",
            }}
            onMouseOver={e => (e.currentTarget.style.color = '#bfae99')}
            onMouseOut={e => (e.currentTarget.style.color = '#7c6f5f')}
          >
            GitHub
          </a>
          <a
            href="https://x.com/rafaelhajjar"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "#7c6f5f",
              textDecoration: "none",
              fontWeight: 600,
              transition: "color 0.2s",
            }}
            onMouseOver={e => (e.currentTarget.style.color = '#bfae99')}
            onMouseOut={e => (e.currentTarget.style.color = '#7c6f5f')}
          >
            X
          </a>
        </div>
      </main>
    </div>
  );
}

import Link from 'next/link';
import {
  ArrowRightIcon,
  ChartBarIcon,
  CheckBadgeIcon,
  ClipboardDocumentCheckIcon,
  CpuChipIcon,
  MapIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';

const capabilities = [
  { icon: ChartBarIcon, title: 'Live voter intelligence', copy: 'Turn surveys, field reports, and news into a constituency-level signal.' },
  { icon: CpuChipIcon, title: 'Campaign copilot', copy: 'Ask hard questions and get evidence-backed recommendations your team can execute.' },
  { icon: MapIcon, title: 'Ground operations', copy: 'Track issues, volunteers, events, and support from district to village.' },
];
const workflow = [
  { icon: ClipboardDocumentCheckIcon, number: '01', title: 'Collect ground truth', copy: 'Bring surveys, constituency observations, election history and public reporting into one structured workspace.' },
  { icon: CpuChipIcon, number: '02', title: 'Model every signal', copy: 'VoteMind scores support, sentiment, issue intensity and uncertainty instead of presenting one unexplained number.' },
  { icon: SparklesIcon, number: '03', title: 'Turn insight into action', copy: 'See what moved, why it moved, and which campaign action deserves attention next.' },
];

export default function HomePage() {
  return (
    <main className="landing-shell">
      <nav className="landing-nav">
        <div className="brand-mark"><span>V</span></div>
        <span className="brand-name">VoteMind <b>AI</b></span>
        <div className="ml-auto flex items-center gap-3">
          <Link href="/auth/login" className="button button-ghost">Sign in</Link>
          <Link href="/auth/signup" className="button button-primary">Create workspace</Link>
        </div>
      </nav>

      <section className="hero-grid">
        <div className="hero-copy">
          <span className="eyebrow"><i /> Built for campaigns that listen</span>
          <h1>Know the ground.<br /><em>Move with clarity.</em></h1>
          <p>VoteMind turns fragmented election data, public sentiment, surveys, and field operations into one focused campaign intelligence system.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/auth/signup" className="button button-primary button-large">
              Start candidate workspace <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/auth/login" className="button button-ghost button-large">Candidate sign in</Link>
          </div>
          <div className="proof-row">
            <div><strong>22</strong><span>Districts mapped</span></div>
            <div><strong>117</strong><span>Assembly seats</span></div>
            <div><strong>1</strong><span>Shared source of truth</span></div>
          </div>
        </div>

        <div className="hero-visual" aria-label="Campaign intelligence preview">
          <div className="map-card">
            <div className="map-card-head"><span>Mohali pulse</span><b>LIVE</b></div>
            <div className="district-map">
              <span className="map-zone zone-a" />
              <span className="map-zone zone-b" />
              <span className="map-zone zone-c" />
              <span className="map-pin pin-a">64</span>
              <span className="map-pin pin-b">52</span>
              <span className="map-pin pin-c">71</span>
            </div>
            <div className="map-footer"><span>Confidence index</span><strong>74%</strong></div>
          </div>
          <div className="floating-card float-sentiment"><small>Sentiment</small><strong>+12.4%</strong><span>↗ this month</span></div>
          <div className="floating-card float-issues"><small>Top issue</small><strong>Water supply</strong><span>1,284 mentions</span></div>
        </div>
      </section>

      <section className="capability-grid">
        {capabilities.map(({ icon: Icon, title, copy }, index) => (
          <article key={title}>
            <span className="capability-number">0{index + 1}</span>
            <Icon className="h-6 w-6" />
            <h2>{title}</h2>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      <section className="landing-section how-section">
        <div className="section-heading">
          <span className="eyebrow"><i /> How VoteMind works</span>
          <h2>A prediction you can question,<br /><em>not just a number you must trust.</em></h2>
          <p>Every outlook combines multiple evidence streams and keeps confidence visible, so teams understand both the opportunity and the uncertainty.</p>
        </div>
        <div className="workflow-grid">
          {workflow.map(({ icon: Icon, number, title, copy }) => (
            <article key={number}>
              <div><span>{number}</span><Icon /></div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section prediction-showcase">
        <div className="prediction-copy">
          <span className="eyebrow"><i /> Transparent prediction</span>
          <h2>See the race and the reasons beneath it.</h2>
          <p>Track estimated support, winning probability, confidence, issue movement and field momentum together. VoteMind is decision support, not a declaration of election results.</p>
          <ul>
            <li><CheckBadgeIcon /> Confidence and freshness shown with every prediction</li>
            <li><ShieldCheckIcon /> Candidate identity and source-aware intelligence</li>
            <li><ChartBarIcon /> Trends reveal movement instead of hiding behind snapshots</li>
          </ul>
          <Link href="/auth/signup" className="button button-primary">Build your workspace <ArrowRightIcon /></Link>
        </div>
        <div className="prediction-demo">
          <div className="demo-head"><span>Election outlook</span><b>Updated today</b></div>
          <div className="demo-score"><strong>62%</strong><span>winning probability</span></div>
          <div className="demo-bars">
            <div><span>Survey signal</span><i><b style={{ width: '72%' }} /></i><strong>72</strong></div>
            <div><span>Field momentum</span><i><b style={{ width: '64%' }} /></i><strong>64</strong></div>
            <div><span>Public sentiment</span><i><b style={{ width: '58%' }} /></i><strong>58</strong></div>
          </div>
          <p>75% model confidence · 24 contributing signals</p>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <span className="eyebrow"><i /> Ready for the ground</span>
          <h2>Make your next campaign decision with a clearer picture.</h2>
        </div>
        <div>
          <Link href="/auth/signup" className="button button-primary button-large">Create candidate account <ArrowRightIcon /></Link>
          <Link href="/auth/login" className="button button-ghost button-large">Sign in</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div><span className="brand-mark">V</span><span className="brand-name">VoteMind <b>AI</b></span></div>
        <p>Evidence-led election intelligence. Predictions are estimates, never guaranteed outcomes.</p>
        <span>© 2026 VoteMind AI</span>
      </footer>
    </main>
  );
}

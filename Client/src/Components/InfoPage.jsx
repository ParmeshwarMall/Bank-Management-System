import Navbar from "./Navbar";
import Footer from "./Footer";
import "../../public/CSS/Info.css";

// Shared frame for the public information pages (About, Services, Contact).
export default function InfoPage({ title, lead, children }) {
  return (
    <>
      <Navbar />
      <header className="info-banner">
        <div className="info-banner-inner">
          <h1>{title}</h1>
          {lead && <p>{lead}</p>}
        </div>
      </header>
      <main className="info">{children}</main>
      <Footer />
    </>
  );
}

// One block of the page: heading on the left, content on the right (stacked on phones).
export function InfoSection({ title, intro, children }) {
  return (
    <section className="info-section">
      <div className="info-section-head">
        <h2>{title}</h2>
        {intro && <p>{intro}</p>}
      </div>
      <div className="info-section-body">{children}</div>
    </section>
  );
}

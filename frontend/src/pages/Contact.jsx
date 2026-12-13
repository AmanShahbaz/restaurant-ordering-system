import { CONTACT, RESTAURANT_NAME } from '../config.js';
import { callLink, instagramLink, whatsAppLink } from '../components/Footer.jsx';
import { InstagramIcon, WhatsAppIcon } from '../components/Icons.jsx';

export default function Contact() {
  return (
    <section className="two-col">
      <div className="card">
        <h1>Contact us</h1>
        <p className="muted">Questions, large orders or catering? Get in touch with {RESTAURANT_NAME}.</p>
        <dl className="contact-list">
          <dt>📍 Address</dt>
          <dd>{CONTACT.address}</dd>
          <dt>📞 Phone</dt>
          <dd><a href={callLink}>{CONTACT.phone}</a></dd>
          <dt>✉️ Email</dt>
          <dd><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></dd>
          <dt>🕒 Opening hours</dt>
          <dd>Every day, {CONTACT.hours}</dd>
        </dl>
      </div>

      <div className="card">
        <h2>Fastest ways to reach us</h2>
        <div className="contact-buttons">
          <a href={callLink} className="btn btn-block">📞 Call now</a>
          <a href={whatsAppLink} className="btn btn-block btn-whatsapp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} /> Chat on WhatsApp
          </a>
          <a href={instagramLink} className="btn btn-block btn-instagram" target="_blank" rel="noopener noreferrer">
            <InstagramIcon size={18} /> Follow @{CONTACT.instagram}
          </a>
        </div>
        <p className="muted small">
          Enjoyed your meal, or something wasn’t right? <a href="#/feedback">Send us feedback</a>.
        </p>
      </div>
    </section>
  );
}

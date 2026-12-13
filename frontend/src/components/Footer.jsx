import { CONTACT, RESTAURANT_NAME, SINCE_YEAR, USE_MOCK } from '../config.js';
import { InstagramIcon, WhatsAppIcon } from './Icons.jsx';

export const callLink = `tel:${CONTACT.phone.replace(/\s/g, '')}`;
export const whatsAppLink = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(
  `Hi ${RESTAURANT_NAME}, I'd like to place an order.`
)}`;
export const instagramLink = `https://www.instagram.com/${CONTACT.instagram}/`;

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-cta">
        <div>
          <strong>Hungry? Order by phone or WhatsApp</strong>
          <p>We answer every day from {CONTACT.hours}.</p>
        </div>
        <div className="footer-cta-buttons">
          <a href={callLink} className="btn btn-light">📞 Call {CONTACT.phone}</a>
          <a href={whatsAppLink} className="btn btn-whatsapp" target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} /> WhatsApp us
          </a>
        </div>
      </div>

      <div className="footer-main">
        <div>
          <div className="footer-brand">🌶️ {RESTAURANT_NAME}</div>
          <p className="footer-since">Serving fresh food since {SINCE_YEAR}</p>
          <p>{CONTACT.address}</p>
        </div>

        <nav aria-label="Footer">
          <strong>Quick links</strong>
          <a href="#/menu">Menu</a>
          <a href="#/contact">Contact us</a>
          <a href="#/feedback">Feedback</a>
        </nav>

        <div>
          <strong>Follow us</strong>
          <div className="socials">
            <a href={instagramLink} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="social instagram">
              <InstagramIcon />
            </a>
            <a href={whatsAppLink} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="social whatsapp">
              <WhatsAppIcon />
            </a>
          </div>
          <p>@{CONTACT.instagram}</p>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} {RESTAURANT_NAME}. All rights reserved. · Since {SINCE_YEAR}
        {USE_MOCK && <div>Mock mode – data is stored in this browser. Open a second tab to see live updates.</div>}
      </div>
    </footer>
  );
}

import { FREE_DELIVERY_MIN, formatPrice } from '../utils/cart.js';

// Thin bar shown above the navigation on every page
export default function AnnouncementBar() {
  return (
    <div className="announcement" role="note">
      🛵 <strong>Free delivery</strong> on orders of {formatPrice(FREE_DELIVERY_MIN)} or more!
    </div>
  );
}

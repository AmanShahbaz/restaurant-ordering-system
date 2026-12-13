// User classes. Each role decides which pages it may open (inheritance +
// polymorphism: the router just calls user.canAccess(path) and every
// subclass answers in its own way).

export class User {
  constructor({ id, name, email, role }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.role = role;
  }

  allowedRoutes() {
    return ['/menu'];
  }

  canAccess(path) {
    return this.allowedRoutes().includes(path);
  }

  get homeRoute() {
    return '/menu';
  }

  get roleLabel() {
    return 'User';
  }

  toJSON() {
    return { id: this.id, name: this.name, email: this.email, role: this.role };
  }
}

export class Customer extends User {
  allowedRoutes() {
    return [...super.allowedRoutes(), '/cart', '/orders'];
  }

  get roleLabel() {
    return 'Customer';
  }
}

export class Staff extends User {
  allowedRoutes() {
    return [...super.allowedRoutes(), '/kitchen'];
  }

  get homeRoute() {
    return '/kitchen';
  }

  get roleLabel() {
    return 'Kitchen staff';
  }
}

export class Admin extends Staff {
  allowedRoutes() {
    return [...super.allowedRoutes(), '/admin/dashboard', '/admin/menu', '/admin/categories', '/admin/users', '/admin/feedback'];
  }

  get homeRoute() {
    return '/admin/dashboard';
  }

  get roleLabel() {
    return 'Administrator';
  }
}

// Factory: turns plain JSON from the API into the right class.
export function createUser(data) {
  if (!data) return null;
  switch (data.role) {
    case 'admin':
      return new Admin(data);
    case 'staff':
      return new Staff(data);
    case 'customer':
      return new Customer(data);
    default:
      throw new Error(`Unknown role: ${data.role}`);
  }
}

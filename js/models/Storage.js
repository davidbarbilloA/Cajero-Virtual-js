export default class Storage {
  static STORAGE_KEY = 'bank.users.v2';
  static SESSION_KEY = 'bank.session.v2';

  static loadAllPlain() {
    try {
      return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  static saveAllPlain(dbPlain) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(dbPlain));
  }

  static getSessionPlain() {
    try {
      return JSON.parse(sessionStorage.getItem(this.SESSION_KEY));
    } catch {
      return null;
    }
  }

  static setSessionPlain(username) {
    sessionStorage.setItem(this.SESSION_KEY, JSON.stringify({ username, at: new Date().toISOString() }));
  }

  static clearSession() {
    sessionStorage.removeItem(this.SESSION_KEY);
  }
}

import UIController from './ui/UIController.js';
import Storage from './models/Storage.js';
import BankService from './services/BankService.js';

    (function init() {
    const ui = new UIController();
    const sess = BankService.getSession();
    if (sess) {
        const client = BankService.getClient(sess.username);
        if (client) {
        ui.enter(client);
        }
    }
})();

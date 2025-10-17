import Storage from '../models/Storage.js';
import BankService from '../services/BankService.js';

export default class UIController {
  constructor() {
    this.ui = {
      auth: document.getElementById('auth'),
      dashboard: document.getElementById('dashboard'),
      view: document.getElementById('view'),
      welcome: document.getElementById('welcome'),
      loginMsg: document.getElementById('loginMsg'),
      regMsg: document.getElementById('regMsg'),
      attemptsInfo: document.getElementById('attemptsInfo'),
      menu: document.querySelector('.menu')
    };

    this.attachInitialButtons();
    this.initEvents();
    this.updateAttemptsUIForInput(); 
  }

  attachInitialButtons() {
    if (!document.getElementById('btn-transfer')) {
      const btnT = document.createElement('button');
      btnT.className = 'btn';
      btnT.dataset.view = 'transfer';
      btnT.id = 'btn-transfer';
      btnT.textContent = 'Transferir';
      this.ui.menu.appendChild(btnT);
      btnT.addEventListener('click', () => this.renderView('transfer'));
    }
    if (!document.getElementById('btn-profile')) {
      const btnP = document.createElement('button');
      btnP.className = 'btn';
      btnP.dataset.view = 'profile';
      btnP.id = 'btn-profile';
      btnP.textContent = 'Perfil';
      this.ui.menu.appendChild(btnP);
      btnP.addEventListener('click', () => this.renderView('profile'));
    }
    if (!document.getElementById('btn-transfer')) {
    const btnT = document.createElement('button');
    btnT.className = 'btn';
    btnT.dataset.view = 'transfer';
    btnT.id = 'btn-transfer';
    btnT.textContent = 'Transferir';
    this.ui.menu.appendChild(btnT);
    btnT.addEventListener('click', () => this.renderView('transfer'));
  }
    if (!document.getElementById('btn-profile')) {
      const btnP = document.createElement('button');
      btnP.className = 'btn';
      btnP.dataset.view = 'profile';
      btnP.id = 'btn-profile';
      btnP.textContent = 'Perfil';
      this.ui.menu.appendChild(btnP);
      btnP.addEventListener('click', () => this.renderView('profile'));
    }

    if (!document.getElementById('reg-type')) {
      const panelGrid = document.querySelector('#panel-register .grid');
      if (panelGrid) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
          <label for="reg-type">Tipo de cuenta</label>
          <select id="reg-type">
            <option value="Ahorros" selected>Ahorros</option>
            <option value="Corriente">Corriente</option>
          </select>
        `;
        panelGrid.appendChild(wrapper);
      }
    }
  }

  setAlert(el, type, msg) {
    el.className = `alert ${type}`;
    el.textContent = msg;
    el.style.display = 'block';
  }
  clearAlert(el) {
    el.style.display = 'none';
    el.textContent = '';
  }

  initEvents() {
    document.getElementById('tab-login').addEventListener('click', () => this.showTab('login'));
    document.getElementById('tab-register').addEventListener('click', () => this.showTab('register'));

    document.getElementById('btn-login').addEventListener('click', () => {
      this.clearAlert(this.ui.loginMsg);
      const u = document.getElementById('login-username').value.trim();
      const p = document.getElementById('login-password').value;
      try {
        const user = BankService.login(u, p);
        this.enter(user);
      } catch (err) {
        this.setAlert(this.ui.loginMsg, 'error', err.message);
        this.updateAttemptsUIForInput(u);
      }
    });

    document.getElementById('btn-register').addEventListener('click', () => {
      this.clearAlert(this.ui.regMsg);
      const payload = {
        username: document.getElementById('reg-username').value.trim(),
        name: document.getElementById('reg-name').value.trim(),
        doc: document.getElementById('reg-id').value.trim(),
        pass: document.getElementById('reg-password').value,
        initial: document.getElementById('reg-initial').value,
        tipo: (document.getElementById('reg-type') && document.getElementById('reg-type').value) || 'Ahorros'
      };
      try {
        const res = BankService.registerUser(payload);
        this.setAlert(this.ui.regMsg, 'success', `Cuenta creada (${res.tipo}): ${res.accountNumber}. Ya puedes iniciar sesión.`);
        this.showTab('login');
      } catch (err) {
        this.setAlert(this.ui.regMsg, 'error', err.message);
      }
    });

    document.getElementById('btn-logout').addEventListener('click', () => {
      BankService.logout();
      location.reload();
    });

    document.querySelectorAll('.menu .btn').forEach(btn => {
      btn.addEventListener('click', () => this.renderView(btn.dataset.view));
    });
  }

  showTab(which) {
    const isLogin = which === 'login';
    document.getElementById('panel-login').hidden = !isLogin;
    document.getElementById('panel-register').hidden = isLogin;
  }

  enter(userInstance) {
    this.ui.auth.hidden = true;
    this.ui.dashboard.hidden = false;
    this.ui.welcome.textContent = `Hola, ${userInstance.nombre || userInstance.usuario} (usuario: ${userInstance.usuario})`;
    this.renderView('saldo');
  }

  updateAttemptsUIForInput(username = null) {
    const sess = BankService.getSession();
    const u = username || (sess && sess.username);
    const attemptsInfoEl = this.ui.attemptsInfo;
    if (!u) {
      attemptsInfoEl.textContent = 'Intentos restantes: 3';
      return;
    }
    const client = BankService.getClient(u);
    if (!client) {
      attemptsInfoEl.textContent = 'Intentos restantes: 3';
      return;
    }
    if (Date.now() < (client.lockedUntil || 0)) {
      attemptsInfoEl.textContent = 'Cuenta bloqueada por 24h';
      return;
    }
    const left = Math.max(0, BankService.MAX_LOGIN_ATTEMPTS - (client.attempts || 0));
    attemptsInfoEl.textContent = `Intentos restantes: ${left}`;
  }

  renderView(view) {
    const sess = BankService.getSession();
    const viewEl = this.ui.view;
    if (!sess) {
      viewEl.innerHTML = `<div class="alert error">Sesión expirada.</div>`;
      return;
    }
    const username = sess.username;
    const client = BankService.getClient(username);
    if (!client) {
      viewEl.innerHTML = `<div class="alert error">Usuario no encontrado.</div>`;
      return;
    }

    const buildAccountsSelect = (selectId) => {
      const accs = client.cuentas || [];
      const options = accs.map(a => `<option value="${a.numeroCuenta}">${a.tipo} - ${a.numeroCuenta} (${a.saldo.toLocaleString('es-CO',{style:'currency',currency:'COP'})})</option>`).join('');
      return `<select id="${selectId}">${options}</select>`;
    };

    if (view === 'saldo') {
      const rows = (client.cuentas || []).map(c => `
        <div class="card" style="margin-bottom:1rem">
          <div class="card-header"><div class="card-title">${c.tipo} - ${c.numeroCuenta}</div></div>
          <div class="card-content"><h2>${c.saldo.toLocaleString('es-CO',{style:'currency',currency:'COP'})}</h2></div>
        </div>
      `).join('');
      viewEl.innerHTML = rows || '<div class="muted">No tienes cuentas.</div>';
      return;
    }

    if (view === 'consignar') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Consignar</div></div>
          <div class="card-content">
            <label for="sel-in">Cuenta</label>
            ${buildAccountsSelect('sel-in')}
            <label for="amount-in">Monto</label>
            <input id="amount-in" type="number" placeholder="0.00" />
            <div class="row" style="margin-top:1.2rem">
              <button id="do-in" class="btn primary">Confirmar</button>
            </div>
            <div id="inMsg" class="alert"></div>
          </div>
        </div>`;
      document.getElementById('do-in').addEventListener('click', () => {
        const account = document.getElementById('sel-in').value;
        const amt = document.getElementById('amount-in').value;
        try {
          const newBal = BankService.transact(username, 'Consignación', account, amt);
          this.setAlert(document.getElementById('inMsg'), 'success', `Consignación exitosa. Nuevo saldo: ${newBal.toLocaleString('es-CO',{style:'currency',currency:'COP'})}`);
        } catch (err) {
          this.setAlert(document.getElementById('inMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'retirar') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Retirar</div></div>
          <div class="card-content">
            <label for="sel-out">Cuenta</label>
            ${buildAccountsSelect('sel-out')}
            <label for="amount-out">Monto</label>
            <input id="amount-out" type="number" placeholder="0.00" />
            <div class="row" style="margin-top:1.2rem">
              <button id="do-out" class="btn danger">Confirmar</button>
            </div>
            <div id="outMsg" class="alert"></div>
          </div>
        </div>`;
      document.getElementById('do-out').addEventListener('click', () => {
        const account = document.getElementById('sel-out').value;
        const amt = document.getElementById('amount-out').value;
        try {
          const newBal = BankService.transact(username, 'Retiro', account, amt);
          this.setAlert(document.getElementById('outMsg'), 'success', `Retiro exitoso. Nuevo saldo: ${newBal.toLocaleString('es-CO',{style:'currency',currency:'COP'})}`);
        } catch (err) {
          this.setAlert(document.getElementById('outMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'movimientos') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Movimientos</div></div>
          <div class="card-content">
            <label for="sel-mov">Cuenta</label>
            ${buildAccountsSelect('sel-mov')}
            <div id="mov-table" style="margin-top:1.2rem"></div>
          </div>
        </div>`;
      const sel = document.getElementById('sel-mov');
      const updateTable = () => {
        const num = sel.value;
        try {
          const rows = BankService.getMovements(username, num).slice().reverse().map(m => `
            <tr>
              <td>${new Date(m.date).toLocaleString()}</td>
              <td>${m.type}</td>
              <td>${Number(m.amount).toLocaleString('es-CO',{style:'currency',currency:'COP'})}</td>
              <td>${Number(m.balanceAfter).toLocaleString('es-CO',{style:'currency',currency:'COP'})}</td>
            </tr>
          `).join('') || `<tr><td colspan="4">Sin movimientos</td></tr>`;
          document.getElementById('mov-table').innerHTML = `<table><thead><tr><th>Fecha</th><th>Tipo</th><th>Monto</th><th>Saldo</th></tr></thead><tbody>${rows}</tbody></table>`;
        } catch (err) {
          document.getElementById('mov-table').innerHTML = `<div class="alert error">${err.message}</div>`;
        }
      };
      sel.addEventListener('change', updateTable);
      updateTable();
      return;
    }

    if (view === 'password') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Cambiar contraseña</div></div>
          <div class="card-content grid grid-2">
            <div>
              <label for="cur-pass">Contraseña actual</label>
              <input id="cur-pass" type="password" />
            </div>
            <div>
              <label for="new-pass">Nueva contraseña</label>
              <input id="new-pass" type="password" />
            </div>
            <div class="row" style="margin-top:1.2rem">
              <button id="do-pass" class="btn warn">Actualizar</button>
            </div>
            <div id="passMsg" class="alert"></div>
          </div>
        </div>`;
      document.getElementById('do-pass').addEventListener('click', () => {
        const cur = document.getElementById('cur-pass').value;
        const neu = document.getElementById('new-pass').value;
        try {
          BankService.changePassword(username, cur, neu);
          this.setAlert(document.getElementById('passMsg'), 'success', 'Contraseña actualizada.');
        } catch (err) {
          this.setAlert(document.getElementById('passMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'transfer') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Transferir Fondos</div></div>
          <div class="card-content">
            <label for="sel-from">Cuenta origen</label>
            ${buildAccountsSelect('sel-from')}
            <label for="target-account">Cuenta destino (número)</label>
            <input id="target-account" placeholder="Ingrese número de cuenta destino" />
            <label for="amount-transfer">Monto</label>
            <input id="amount-transfer" type="number" placeholder="0.00" />
            <div class="row" style="margin-top:1.2rem">
              <button id="do-transfer" class="btn primary">Enviar</button>
            </div>
            <div id="transferMsg" class="alert"></div>
          </div>
        </div>`;
      document.getElementById('do-transfer').addEventListener('click', () => {
        const from = document.getElementById('sel-from').value;
        const to = document.getElementById('target-account').value.trim();
        const amt = document.getElementById('amount-transfer').value;
        try {
          const res = BankService.transferir(username, from, to, amt);
          this.setAlert(document.getElementById('transferMsg'), 'success', `Transferencia completa. Saldo origen: ${res.nuevoSaldoOrigen.toLocaleString('es-CO',{style:'currency',currency:'COP'})}`);
        } catch (err) {
          this.setAlert(document.getElementById('transferMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'profile') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Perfil y Cuentas</div></div>
          <div class="card-content">
            <label for="pf-nombre">Nombre</label>
            <input id="pf-nombre" value="${client.nombre || ''}" />
            <label for="pf-apellido">Apellido</label>
            <input id="pf-apellido" value="${client.apellido || ''}" />
            <label for="pf-direccion">Dirección</label>
            <input id="pf-direccion" value="${client.direccion || ''}" />
            <label for="pf-id">Documento</label>
            <input id="pf-id" value="${client.numeroIdentificacion || ''}" />
            <div class="row" style="margin-top:1.2rem">
              <button id="save-profile" class="btn primary">Guardar</button>
              <button id="create-account" class="btn">Crear nueva cuenta</button>
            </div>
            <div id="profileMsg" class="alert"></div>
            <hr style="margin:1.2rem 0" />
            <div>
              <h4>Cuentas</h4>
              <div id="accounts-list"></div>
            </div>
          </div>
        </div>`;
      document.getElementById('save-profile').addEventListener('click', () => {
        const data = {
          nombre: document.getElementById('pf-nombre').value.trim(),
          apellido: document.getElementById('pf-apellido').value.trim(),
          direccion: document.getElementById('pf-direccion').value.trim(),
          numeroIdentificacion: document.getElementById('pf-id').value.trim()
        };
        try {
          BankService.updateProfile(username, data);
          this.setAlert(document.getElementById('profileMsg'), 'success', 'Perfil actualizado.');
        } catch (err) {
          this.setAlert(document.getElementById('profileMsg'), 'error', err.message);
        }
      });
      document.getElementById('create-account').addEventListener('click', () => {
        const tipo = prompt('Tipo de cuenta (Ahorros / Corriente). Escribe Ahorros o Corriente:', 'Ahorros');
        if (!tipo) return;
        const inicial = prompt('Depósito inicial (0 si no quieres):', '0');
        try {
          const acc = BankService.createAccountForUser(username, tipo === 'Corriente' ? 'Corriente' : 'Ahorros', Number(inicial || 0));
          this.setAlert(document.getElementById('profileMsg'), 'success', `Cuenta creada: ${acc}`);
          this.renderView('profile');
        } catch (err) {
          this.setAlert(document.getElementById('profileMsg'), 'error', err.message);
        }
      });

      const accList = client.cuentas.map(a => `<div style="padding:.6rem;border:.1rem solid var(--border);margin-bottom:.6rem">
        <strong>${a.tipo}</strong> - ${a.numeroCuenta} — ${a.saldo.toLocaleString('es-CO',{style:'currency',currency:'COP'})}
        </div>`).join('');
      document.getElementById('accounts-list').innerHTML = accList || '<div class="muted">Sin cuentas</div>';
      return;
    }

    viewEl.innerHTML = `<div class="muted">Vista no encontrada</div>`;
  }
}

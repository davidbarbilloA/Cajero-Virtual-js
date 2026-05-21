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
      attemptsInfo: document.getElementById('attemptsInfo'),
      menu: document.querySelector('#dashboard .menu'),

      adminDashboard: document.getElementById('admin-dashboard'),
      adminView: document.getElementById('admin-view'),
      adminWelcome: document.getElementById('admin-welcome')
    };

    this.attachClientButtons();
    this.initEvents();
    this.updateAttemptsUIForInput(); 
  }

  attachClientButtons() {
    if (!this.ui.menu) return;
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
  }

  setAlert(el, type, msg) {
    el.className = `alert ${type}`;
    el.textContent = msg;
    el.style.display = 'block';
  }
  
  clearAlert(el) {
    if (el) {
      el.style.display = 'none';
      el.textContent = '';
    }
  }

  initEvents() {
    // Iniciar sesión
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

    // Cerrar sesión cliente
    document.getElementById('btn-logout').addEventListener('click', () => {
      BankService.logout();
      location.reload();
    });

    // Cerrar sesión admin
    document.getElementById('btn-admin-logout').addEventListener('click', () => {
      BankService.logout();
      location.reload();
    });

    // Eventos de botones de menú del cliente
    document.querySelectorAll('#dashboard .menu .btn').forEach(btn => {
      btn.addEventListener('click', () => this.renderView(btn.dataset.view));
    });

    // Eventos de botones de menú del administrador
    document.querySelectorAll('[data-admin-view]').forEach(btn => {
      btn.addEventListener('click', () => this.renderAdminView(btn.dataset.adminView));
    });
  }

  enter(userInstance) {
    this.ui.auth.hidden = true;
    
    if (userInstance.rol === 'admin') {
      this.ui.adminDashboard.hidden = false;
      this.ui.adminWelcome.textContent = `Administrador: ${userInstance.nombre || userInstance.usuario}`;
      this.renderAdminView('users');
    } else {
      this.ui.dashboard.hidden = false;
      this.ui.welcome.textContent = `Hola, ${userInstance.nombre || userInstance.usuario} (usuario: ${userInstance.usuario})`;
      this.renderView('saldo');
    }
  }

  updateAttemptsUIForInput(username = null) {
    const sess = BankService.getSession();
    const u = username || (sess && sess.username);
    const attemptsInfoEl = this.ui.attemptsInfo;
    if (!attemptsInfoEl) return;
    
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

  // --- RENDERS DE CLIENTE ---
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

    // Activar botón del menú del cliente
    document.querySelectorAll('#dashboard .menu .btn').forEach(btn => {
      if (btn.dataset.view === view) {
        btn.classList.add('primary');
      } else {
        btn.classList.remove('primary');
      }
    });

    const buildAccountsSelect = (selectId) => {
      const accs = client.cuentas || [];
      const options = accs.map(a => `<option value="${a.numeroCuenta}">${a.tipo} - ${a.numeroCuenta} (${a.saldo.toLocaleString('es-CO',{style:'currency',currency:'COP'})})</option>`).join('');
      return `<select id="${selectId}">${options}</select>`;
    };

    if (view === 'saldo') {
      const rows = (client.cuentas || []).map(c => `
        <div class="card" style="margin-bottom:1.6rem">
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
          <div class="card-header"><div class="card-title">Consignar Fondos</div></div>
          <div class="card-content">
            <label for="sel-in">Cuenta de Destino</label>
            ${buildAccountsSelect('sel-in')}
            <label for="amount-in" style="margin-top: 1rem">Monto (COP)</label>
            <input id="amount-in" type="number" placeholder="Ingrese el monto" />
            <div class="row" style="margin-top:1.6rem">
              <button id="do-in" class="btn primary">Confirmar Consignación</button>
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
          document.getElementById('amount-in').value = '';
          // Actualizar el dropdown
          setTimeout(() => this.renderView('consignar'), 1500);
        } catch (err) {
          this.setAlert(document.getElementById('inMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'retirar') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Retirar Fondos</div></div>
          <div class="card-content">
            <label for="sel-out">Cuenta de Origen</label>
            ${buildAccountsSelect('sel-out')}
            <label for="amount-out" style="margin-top: 1rem">Monto (COP)</label>
            <input id="amount-out" type="number" placeholder="Ingrese el monto a retirar" />
            <div class="row" style="margin-top:1.6rem">
              <button id="do-out" class="btn danger">Confirmar Retiro</button>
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
          document.getElementById('amount-out').value = '';
          setTimeout(() => this.renderView('retirar'), 1500);
        } catch (err) {
          this.setAlert(document.getElementById('outMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'movimientos') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Historial de Movimientos</div></div>
          <div class="card-content">
            <label for="sel-mov">Seleccionar Cuenta</label>
            ${buildAccountsSelect('sel-mov')}
            <div id="mov-table" style="margin-top:1.6rem; overflow-x: auto"></div>
          </div>
        </div>`;
      const sel = document.getElementById('sel-mov');
      const updateTable = () => {
        const num = sel.value;
        if (!num) {
          document.getElementById('mov-table').innerHTML = '<div class="muted">No tienes cuentas.</div>';
          return;
        }
        try {
          const rows = BankService.getMovements(username, num).slice().reverse().map(m => `
            <tr>
              <td>${new Date(m.date).toLocaleString()}</td>
              <td>${m.type}</td>
              <td style="color: ${m.type === 'Retiro' || m.type.includes('Transferencia a') ? 'var(--danger)' : 'var(--success)'}">
                ${m.type === 'Retiro' || m.type.includes('Transferencia a') ? '-' : '+'}${Number(m.amount).toLocaleString('es-CO',{style:'currency',currency:'COP'})}
              </td>
              <td>${Number(m.balanceAfter).toLocaleString('es-CO',{style:'currency',currency:'COP'})}</td>
            </tr>
          `).join('') || `<tr><td colspan="4" style="text-align: center">Sin movimientos registrados</td></tr>`;
          document.getElementById('mov-table').innerHTML = `<table><thead><tr><th>Fecha</th><th>Tipo</th><th>Monto</th><th>Saldo Final</th></tr></thead><tbody>${rows}</tbody></table>`;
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
          <div class="card-header"><div class="card-title">Cambiar Contraseña</div></div>
          <div class="card-content">
            <div class="grid grid-2">
              <div>
                <label for="cur-pass">Contraseña actual</label>
                <input id="cur-pass" type="password" placeholder="••••" />
              </div>
              <div>
                <label for="new-pass">Nueva contraseña</label>
                <input id="new-pass" type="password" placeholder="Mínimo 4 caracteres" />
              </div>
            </div>
            <div class="row" style="margin-top:1.6rem">
              <button id="do-pass" class="btn primary">Actualizar Contraseña</button>
            </div>
            <div id="passMsg" class="alert"></div>
          </div>
        </div>`;
      document.getElementById('do-pass').addEventListener('click', () => {
        const cur = document.getElementById('cur-pass').value;
        const neu = document.getElementById('new-pass').value;
        try {
          BankService.changePassword(username, cur, neu);
          this.setAlert(document.getElementById('passMsg'), 'success', 'Contraseña actualizada correctamente.');
          document.getElementById('cur-pass').value = '';
          document.getElementById('new-pass').value = '';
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
            <label for="sel-from">Cuenta Origen</label>
            ${buildAccountsSelect('sel-from')}
            <label for="target-account" style="margin-top: 1rem">Número de Cuenta Destino</label>
            <input id="target-account" placeholder="Ej: 987654" />
            <label for="amount-transfer" style="margin-top: 1rem">Monto (COP)</label>
            <input id="amount-transfer" type="number" placeholder="0.00" />
            <div class="row" style="margin-top:1.6rem">
              <button id="do-transfer" class="btn primary">Realizar Transferencia</button>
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
          this.setAlert(document.getElementById('transferMsg'), 'success', `Transferencia completa. Saldo origen actual: ${res.nuevoSaldoOrigen.toLocaleString('es-CO',{style:'currency',currency:'COP'})}`);
          document.getElementById('target-account').value = '';
          document.getElementById('amount-transfer').value = '';
          setTimeout(() => this.renderView('transfer'), 2000);
        } catch (err) {
          this.setAlert(document.getElementById('transferMsg'), 'error', err.message);
        }
      });
      return;
    }

    if (view === 'profile') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Perfil de Usuario</div></div>
          <div class="card-content">
            <div class="grid grid-2">
              <div>
                <label for="pf-nombre">Nombre</label>
                <input id="pf-nombre" value="${client.nombre || ''}" />
              </div>
              <div>
                <label for="pf-apellido">Apellido</label>
                <input id="pf-apellido" value="${client.apellido || ''}" />
              </div>
              <div>
                <label for="pf-direccion">Dirección</label>
                <input id="pf-direccion" value="${client.direccion || ''}" />
              </div>
              <div>
                <label for="pf-id">Documento de Identificación</label>
                <input id="pf-id" value="${client.numeroIdentificacion || ''}" />
              </div>
            </div>
            <div class="row" style="margin-top:1.6rem">
              <button id="save-profile" class="btn primary">Guardar Datos</button>
              <button id="create-account" class="btn">Crear Cuenta Adicional</button>
            </div>
            <div id="profileMsg" class="alert"></div>
            
            <hr style="margin: 2rem 0; border: none; border-top: 1px solid var(--border)" />
            
            <div>
              <h4 style="margin-bottom: 1rem">Cuentas Vinculadas</h4>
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
          this.setAlert(document.getElementById('profileMsg'), 'success', 'Perfil actualizado con éxito.');
          this.ui.welcome.textContent = `Hola, ${data.nombre || client.usuario} (usuario: ${client.usuario})`;
        } catch (err) {
          this.setAlert(document.getElementById('profileMsg'), 'error', err.message);
        }
      });
      
      document.getElementById('create-account').addEventListener('click', () => {
        const tipo = prompt('Ingrese tipo de cuenta (Ahorros / Corriente):', 'Ahorros');
        if (!tipo) return;
        const inicial = prompt('Depósito inicial:', '0');
        try {
          const acc = BankService.createAccountForUser(username, tipo === 'Corriente' ? 'Corriente' : 'Ahorros', Number(inicial || 0));
          this.setAlert(document.getElementById('profileMsg'), 'success', `Cuenta adicional creada: ${acc}`);
          setTimeout(() => this.renderView('profile'), 1500);
        } catch (err) {
          this.setAlert(document.getElementById('profileMsg'), 'error', err.message);
        }
      });

      const accList = client.cuentas.map(a => `
        <div style="padding: 1.2rem; border: .1rem solid var(--border); border-radius: 1rem; margin-bottom: 1rem; background: rgba(0, 0, 0, 0.15)">
          <strong>${a.tipo}</strong> — Número: ${a.numeroCuenta} — Saldo: <strong style="color: var(--accent)">${a.saldo.toLocaleString('es-CO',{style:'currency',currency:'COP'})}</strong>
        </div>
      `).join('');
      document.getElementById('accounts-list').innerHTML = accList || '<div class="muted">Sin cuentas activas</div>';
      return;
    }
  }

  // --- RENDERS DE ADMINISTRADOR ---
  renderAdminView(view) {
    const sess = BankService.getSession();
    const viewEl = this.ui.adminView;
    if (!sess) {
      viewEl.innerHTML = `<div class="alert error">Sesión expirada.</div>`;
      return;
    }

    // Activar botón del menú del administrador
    document.querySelectorAll('[data-admin-view]').forEach(btn => {
      if (btn.dataset.adminView === view) {
        btn.classList.add('primary');
      } else {
        btn.classList.remove('primary');
      }
    });

    if (view === 'users') {
      const users = BankService.getAllUsers();
      
      const rows = users.map(u => {
        const roleBadge = u.rol === 'admin' 
          ? `<span class="badge admin">Admin</span>` 
          : `<span class="badge cliente">Cliente</span>`;
          
        const accountsList = (u.cuentas || []).map(a => 
          `<div style="font-size: 1.3rem">${a.tipo}: <strong>${a.numeroCuenta}</strong> (${a.saldo.toLocaleString('es-CO', {style: 'currency', currency: 'COP'})})</div>`
        ).join('') || '<div class="muted" style="font-size: 1.3rem">Sin cuentas</div>';

        return `
          <tr>
            <td>
              <strong style="font-size: 1.5rem">${u.nombre || u.usuario}</strong><br>
              <span class="muted" style="font-size: 1.2rem">@${u.usuario}</span>
            </td>
            <td>${u.numeroIdentificacion || 'N/A'}</td>
            <td>${roleBadge}</td>
            <td>${accountsList}</td>
            <td>
              <button class="btn primary" onclick="window.adminSelectUser('${u.usuario}')" style="padding: 0.6rem 1.2rem; font-size: 1.2rem">Gestionar</button>
            </td>
          </tr>
        `;
      }).join('');

      viewEl.innerHTML = `
        <div class="card" style="margin-bottom: 1.6rem">
          <div class="card-header"><div class="card-title">Usuarios Registrados</div></div>
          <div class="card-content">
            <div style="overflow-x: auto">
              <table>
                <thead>
                  <tr>
                    <th>Nombre / Usuario</th>
                    <th>Documento</th>
                    <th>Rol</th>
                    <th>Cuentas</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        
        <div id="admin-user-details" class="card" style="display: none; margin-bottom: 2rem">
          <!-- Detalles y controles de usuario seleccionado -->
        </div>
      `;

      window.adminSelectUser = (username) => {
        this.adminShowUserDetails(username);
      };
      return;
    }

    if (view === 'create') {
      viewEl.innerHTML = `
        <div class="card">
          <div class="card-header"><div class="card-title">Crear Nuevo Usuario</div></div>
          <div class="card-content">
            <div class="grid grid-2">
              <div>
                <label for="adm-username">Usuario</label>
                <input id="adm-username" placeholder="Nombre de usuario" required>
              </div>
              <div>
                <label for="adm-name">Nombre Completo</label>
                <input id="adm-name" placeholder="Ej: Juan Pérez" required>
              </div>
              <div>
                <label for="adm-id">Documento de Identidad</label>
                <input id="adm-id" placeholder="Cédula o Pasaporte" required>
              </div>
              <div>
                <label for="adm-password">Contraseña</label>
                <input id="adm-password" type="password" placeholder="Mínimo 4 caracteres" required>
              </div>
              <div>
                <label for="adm-role">Rol del Usuario</label>
                <select id="adm-role">
                  <option value="cliente" selected>Cliente Normal</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div>
                <label for="adm-type">Tipo de Cuenta Inicial</label>
                <select id="adm-type">
                  <option value="Ahorros" selected>Ahorros</option>
                  <option value="Corriente">Corriente</option>
                </select>
              </div>
              <div>
                <label for="adm-initial">Depósito Inicial (COP)</label>
                <input id="adm-initial" type="number" min="0" placeholder="0.00" value="0">
              </div>
            </div>
            <div class="row" style="margin-top: 1.8rem">
              <button id="btn-adm-save" class="btn primary">Crear Usuario</button>
            </div>
            <div id="adm-create-msg" class="alert"></div>
          </div>
        </div>
      `;

      document.getElementById('btn-adm-save').addEventListener('click', () => {
        const msgEl = document.getElementById('adm-create-msg');
        this.clearAlert(msgEl);
        
        const payload = {
          username: document.getElementById('adm-username').value.trim(),
          name: document.getElementById('adm-name').value.trim(),
          doc: document.getElementById('adm-id').value.trim(),
          pass: document.getElementById('adm-password').value,
          initial: document.getElementById('adm-initial').value,
          tipo: document.getElementById('adm-type').value,
          rol: document.getElementById('adm-role').value
        };

        try {
          const res = BankService.registerUser(payload);
          this.setAlert(msgEl, 'success', `Usuario creado con éxito. Cuenta inicial (${res.tipo}): ${res.accountNumber}`);
          // Limpiar entradas
          document.getElementById('adm-username').value = '';
          document.getElementById('adm-name').value = '';
          document.getElementById('adm-id').value = '';
          document.getElementById('adm-password').value = '';
          document.getElementById('adm-initial').value = '0';
        } catch (err) {
          this.setAlert(msgEl, 'error', err.message);
        }
      });
      return;
    }
  }

  adminShowUserDetails(username) {
    const detailsEl = document.getElementById('admin-user-details');
    if (!detailsEl) return;
    
    const client = BankService.getClient(username);
    if (!client) {
      detailsEl.style.display = 'none';
      return;
    }

    detailsEl.style.display = 'block';
    detailsEl.scrollIntoView({ behavior: 'smooth' });

    const accountsOptions = (client.cuentas || []).map(a => 
      `<option value="${a.numeroCuenta}">${a.tipo} - ${a.numeroCuenta} (Saldo: ${a.saldo.toLocaleString('es-CO', {style: 'currency', currency: 'COP'})})</option>`
    ).join('');

    detailsEl.innerHTML = `
      <div class="card-header">
        <div class="card-title">Gestionar: ${client.nombre || client.usuario} (@${client.usuario})</div>
      </div>
      <div class="card-content">
        <div class="grid grid-2">
          <!-- Modificar contraseña -->
          <div style="border-right: .1rem solid var(--border); padding-right: 2rem">
            <h4 style="margin-bottom: 1rem">Cambiar Contraseña</h4>
            <label for="adm-new-pass">Nueva Contraseña</label>
            <input id="adm-new-pass" type="password" placeholder="Mínimo 4 caracteres">
            <div class="row" style="margin-top: 1.2rem">
              <button id="btn-adm-change-pass" class="btn primary">Actualizar Contraseña</button>
            </div>
            <div id="adm-pass-msg" class="alert"></div>
          </div>
          
          <!-- Ajustar saldo -->
          <div style="padding-left: 2rem">
            <h4 style="margin-bottom: 1rem">Ajustar Saldo de Cuentas</h4>
            ${accountsOptions.length > 0 ? `
              <label for="adm-account-select">Seleccionar Cuenta</label>
              <select id="adm-account-select">
                ${accountsOptions}
              </select>
              <label for="adm-new-balance" style="margin-top: .8rem">Nuevo Saldo (COP)</label>
              <input id="adm-new-balance" type="number" placeholder="Ej: 500000" min="0">
              <div class="row" style="margin-top: 1.2rem">
                <button id="btn-adm-adjust-balance" class="btn danger">Aplicar Ajuste de Saldo</button>
              </div>
            ` : `<p class="muted">Este usuario no posee cuentas bancarias asociadas.</p>`}
            <div id="adm-balance-msg" class="alert"></div>
          </div>
        </div>
      </div>
    `;

    // Event listener para actualizar contraseña
    document.getElementById('btn-adm-change-pass').addEventListener('click', () => {
      const msgEl = document.getElementById('adm-pass-msg');
      this.clearAlert(msgEl);
      const newPass = document.getElementById('adm-new-pass').value;
      try {
        BankService.adminUpdatePassword(username, newPass);
        this.setAlert(msgEl, 'success', 'Contraseña administrativa actualizada.');
        document.getElementById('adm-new-pass').value = '';
      } catch (err) {
        this.setAlert(msgEl, 'error', err.message);
      }
    });

    // Event listener para ajustar saldo
    const adjustBtn = document.getElementById('btn-adm-adjust-balance');
    if (adjustBtn) {
      adjustBtn.addEventListener('click', () => {
        const msgEl = document.getElementById('adm-balance-msg');
        this.clearAlert(msgEl);
        const accountNum = document.getElementById('adm-account-select').value;
        const newBalance = document.getElementById('adm-new-balance').value;
        try {
          const resBalance = BankService.adminUpdateBalance(username, accountNum, newBalance);
          this.setAlert(msgEl, 'success', `Saldo ajustado. Nuevo saldo: ${resBalance.toLocaleString('es-CO', {style: 'currency', currency: 'COP'})}`);
          
          setTimeout(() => {
            this.adminShowUserDetails(username);
            this.renderAdminView('users');
          }, 1500);
        } catch (err) {
          this.setAlert(msgEl, 'error', err.message);
        }
      });
    }
  }
}

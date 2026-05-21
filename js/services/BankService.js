import Storage from '../models/Storage.js';
import Cliente from '../models/Cliente.js';
import Cuenta from '../models/Cuenta.js';
import CuentaAhorros from '../models/CuentaAhorros.js';
import CuentaCorriente from '../models/CuentaCorriente.js';

export default class BankService {
  static DAY_MS = 24 * 60 * 60 * 1000;
  static MAX_LOGIN_ATTEMPTS = 3;

  static hydrateAll() {
    let plain = Storage.loadAllPlain();
    if (!plain) {
      plain = {};
    }
    let updated = false;

    if (!plain["admin"]) {
      plain["admin"] = {
        usuario: "admin",
        contrasena: "admin",
        nombre: "Administrador",
        apellido: "Sistema",
        direccion: "Sede Central",
        numeroIdentificacion: "00000000",
        rol: "admin",
        cuentas: [],
        attempts: 0,
        lockedUntil: 0
      };
      updated = true;
    }

    if (!plain["user"]) {
      plain["user"] = {
        usuario: "user",
        contrasena: "1234",
        nombre: "Juan",
        apellido: "Pérez",
        direccion: "Calle Falsa 123",
        numeroIdentificacion: "10203040",
        rol: "cliente",
        cuentas: [
          {
            numeroCuenta: "987654",
            saldo: 1500000,
            tipo: "Ahorros",
            movimientos: [
              {
                type: "Consignación inicial",
                amount: 1500000,
                date: new Date().toISOString(),
                balanceAfter: 1500000,
                desc: "Apertura de cuenta"
              }
            ]
          }
        ],
        attempts: 0,
        lockedUntil: 0
      };
      updated = true;
    }

    if (updated) {
      Storage.saveAllPlain(plain);
    }

    const clients = {};
    for (const u in plain) {
      const p = plain[u];
      const c = new Cliente({
        usuario: p.usuario,
        contrasena: p.contrasena,
        nombre: p.nombre,
        apellido: p.apellido,
        direccion: p.direccion,
        numeroIdentificacion: p.numeroIdentificacion,
        rol: p.rol || 'cliente'
      });

      c.cuentas = (p.cuentas || []).map(cplain => {
        if (cplain.tipo === 'Corriente') {
          const cc = new CuentaCorriente(
            cplain.numeroCuenta,
            cplain.saldo,
            cplain.sobregiroPermitido || 500000
          );
          cc.movimientos = (cplain.movimientos || []).slice();
          return cc;
        } else if (cplain.tipo === 'Ahorros') {
          const ca = new CuentaAhorros(cplain.numeroCuenta, cplain.saldo);
          ca.movimientos = (cplain.movimientos || []).slice();
          return ca;
        } else {
          const cb = new Cuenta(cplain.numeroCuenta, cplain.saldo);
          cb.movimientos = (cplain.movimientos || []).slice();
          return cb;
        }
      });
      c.attempts = p.attempts || 0;
      c.lockedUntil = p.lockedUntil || 0;
      clients[u] = c;
    }
    return clients;
  }

  static persistAll(clientsByUser) {
    const plain = {};
    for (const u in clientsByUser) {
      const c = clientsByUser[u];
      if (typeof c.toJSON === 'function') {
        const pj = c.toJSON();
        pj.attempts = c.attempts || 0;
        pj.lockedUntil = c.lockedUntil || 0;
        plain[u] = pj;
      } else {
        plain[u] = c;
      }
    }
    Storage.saveAllPlain(plain);
  }

  // Numero de cuenta
  static generateAccountNumber() {
    const rand = Math.floor(Math.random() * 9000) + 1000;
    return `${Date.now().toString().slice(-6)}${rand}`;
  }

  // --- Reg usuario nuevo
  static registerUser({ username, name, doc, pass, initial, tipo = 'Ahorros', rol = 'cliente' }) {
    if (!username || !name || !doc || !pass) throw new Error('Faltan campos.');
    const clients = this.hydrateAll();
    if (clients[username]) throw new Error('Usuario ya existe.');

    const cliente = new Cliente({
      usuario: username,
      contrasena: pass,
      nombre: name,
      apellido: '',
      direccion: '',
      numeroIdentificacion: doc,
      rol: rol
    });

    const accNum = this.generateAccountNumber();
    const initialAmount = Number(initial) || 0;

    // crear tipo de cuenta
    let cuenta;
    if (String(tipo).toLowerCase() === 'corriente') {
      cuenta = new CuentaCorriente(accNum, initialAmount, 500000);
    } else {
      cuenta = new CuentaAhorros(accNum, initialAmount);
    }

    // registrar consignación inicial
    if (initialAmount > 0) {
      cuenta.movimientos.push({
        type: 'Consignación inicial',
        amount: initialAmount,
        date: new Date().toISOString(),
        balanceAfter: cuenta.saldo
      });
    }

    cliente.agregarCuenta(cuenta);
    cliente.attempts = 0;
    cliente.lockedUntil = 0;

    clients[username] = cliente;
    this.persistAll(clients);
    return { tipo: cuenta.tipo, accountNumber: cuenta.numeroCuenta };
  }

  // log in
  static login(username, pass) {
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Usuario no encontrado');

    if (Date.now() < (client.lockedUntil || 0)) {
      const hrs = Math.ceil((client.lockedUntil - Date.now()) / 3600000);
      throw new Error(`Cuenta bloqueada por ${hrs}h.`);
    }

    if (client.contrasena !== pass) {
      client.attempts = (client.attempts || 0) + 1;
      if (client.attempts >= this.MAX_LOGIN_ATTEMPTS) {
        client.lockedUntil = Date.now() + this.DAY_MS;
        client.attempts = 0;
        this.persistAll(clients);
        throw new Error('Cuenta bloqueada por 24 horas.');
      }
      this.persistAll(clients);
      throw new Error(
        `Contraseña incorrecta. Intentos restantes: ${this.MAX_LOGIN_ATTEMPTS - client.attempts}`
      );
    }

    client.attempts = 0;
    this.persistAll(clients);
    Storage.setSessionPlain(username);
    return client;
  }

  static logout() {
    Storage.clearSession();
  }

  static getClient(username) {
    const clients = this.hydrateAll();
    return clients[username] || null;
  }

  // transaccion
  static transact(username, tipo, numeroCuenta, amount, desc = '') {
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Sesión inválida');

    const monto = Number(amount);
    if (!Number.isFinite(monto) || monto <= 0) {
      throw new Error('Monto inválido o negativo.');
    }

    const cuenta = client.obtenerCuentaPorNumero(numeroCuenta);
    if (!cuenta) throw new Error('Cuenta no encontrada');

    let nuevoSaldo;
    if (tipo === 'Consignación' || tipo === 'Depósito') {
      nuevoSaldo = cuenta.realizarDeposito(monto, desc);
    } else if (tipo === 'Retiro') {
      nuevoSaldo = cuenta.realizarRetiro(monto, desc);
    } else {
      throw new Error('Tipo de transacción no soportado');
    }

    this.persistAll(clients);
    return nuevoSaldo;
  }

  // transferir entre cuenta
  static transferir(usernameFrom, numeroCuentaFrom, numeroCuentaTo, amount) {
    const clients = this.hydrateAll();
    const clientFrom = clients[usernameFrom];
    if (!clientFrom) throw new Error('Sesión inválida');

    const cuentaFrom = clientFrom.obtenerCuentaPorNumero(numeroCuentaFrom);
    if (!cuentaFrom) throw new Error('Cuenta origen no encontrada');

    let cuentaTo = null;
    let ownerTo = null;

    for (const u in clients) {
      const c = clients[u];
      const cc = c.obtenerCuentaPorNumero(numeroCuentaTo);
      if (cc) {
        cuentaTo = cc;
        ownerTo = c;
        break;
      }
    }

    if (!cuentaTo) throw new Error('Cuenta destino no encontrada');

    cuentaFrom.realizarRetiro(amount, `Transferencia a ${numeroCuentaTo}`);
    cuentaTo.realizarDeposito(amount, `Transferencia desde ${numeroCuentaFrom}`);

    this.persistAll(clients);
    return { nuevoSaldoOrigen: cuentaFrom.saldo, nuevoSaldoDestino: cuentaTo.saldo };
  }

  // ccambio de pass
  static changePassword(username, currentPass, newPass) {
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Sesión inválida');
    client.cambiarContrasena(currentPass, newPass);
    this.persistAll(clients);
    return true;
  }

  // actualizador de datos
  static updateProfile(username, data) {
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Sesión inválida');
    client.actualizarDatos(data);
    this.persistAll(clients);
    return true;
  }

  // añadir una cuenta adicional
  static createAccountForUser(username, tipo = 'Ahorros', initial = 0) {
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Sesión inválida');

    const accNum = this.generateAccountNumber();
    let cuenta;
    if (tipo === 'Corriente') {
      cuenta = new CuentaCorriente(accNum, Number(initial) || 0, 500000);
    } else {
      cuenta = new CuentaAhorros(accNum, Number(initial) || 0);
    }

    if (Number(initial) > 0)
      cuenta.movimientos.push({
        type: 'Consignación inicial',
        amount: Number(initial),
        date: new Date().toISOString(),
        balanceAfter: cuenta.saldo
      });

    client.agregarCuenta(cuenta);
    this.persistAll(clients);
    return cuenta.numeroCuenta;
  }

  static getUserAccountsPlain(username) {
    const client = this.getClient(username);
    if (!client) return [];
    return client.cuentas.map(c => ({
      numeroCuenta: c.numeroCuenta,
      tipo: c.tipo,
      saldo: c.saldo
    }));
  }

  // movimientos
  static getMovements(username, numeroCuenta) {
    const client = this.getClient(username);
    if (!client) throw new Error('Sesión inválida');
    return client.consultarMovimientos(numeroCuenta);
  }

  static getSession() {
    return Storage.getSessionPlain();
  }

  static getAllUsers() {
    const clients = this.hydrateAll();
    return Object.values(clients);
  }

  static adminUpdatePassword(username, newPass) {
    if (!newPass || newPass.length < 4) throw new Error('La contraseña debe tener 4+ caracteres');
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Usuario no encontrado');
    client.contrasena = newPass;
    this.persistAll(clients);
    return true;
  }

  static adminUpdateBalance(username, numeroCuenta, newBalance) {
    const bal = Number(newBalance);
    if (!Number.isFinite(bal) || bal < 0) throw new Error('Monto de saldo inválido');
    const clients = this.hydrateAll();
    const client = clients[username];
    if (!client) throw new Error('Usuario no encontrado');
    const cuenta = client.obtenerCuentaPorNumero(numeroCuenta);
    if (!cuenta) throw new Error('Cuenta no encontrada');
    
    const diff = bal - cuenta.saldo;
    cuenta.saldo = Math.round(bal * 100) / 100;
    cuenta.movimientos.push({
      type: 'Ajuste de saldo (Admin)',
      amount: Math.abs(diff),
      date: new Date().toISOString(),
      balanceAfter: cuenta.saldo,
      desc: `Ajuste administrativo (${diff >= 0 ? '+' : '-'})`
    });
    
    this.persistAll(clients);
    return cuenta.saldo;
  }
}

import CuentaAhorros from './CuentaAhorros.js';
import CuentaCorriente from './CuentaCorriente.js';

export default class Cliente {
  constructor({ usuario, contrasena, nombre = '', apellido = '', direccion = '', numeroIdentificacion = '', rol = 'cliente' }) {
    this.usuario = String(usuario);
    this.contrasena = String(contrasena);
    this.nombre = nombre || '';
    this.apellido = apellido || '';
    this.direccion = direccion || '';
    this.numeroIdentificacion = numeroIdentificacion || '';
    this.rol = rol || 'cliente';
    this.cuentas = [];
  }

  agregarCuenta(cuenta) {
    this.cuentas.push(cuenta);
  }

  obtenerCuentaPorNumero(numero) {
    return this.cuentas.find(c => String(c.numeroCuenta) === String(numero)) || null;
  }

  consultarSaldo(numeroCuenta) {
    const c = this.obtenerCuentaPorNumero(numeroCuenta);
    if (!c) throw new Error('Cuenta no encontrada');
    return c.consultarSaldo();
  }

  realizarDeposito(numeroCuenta, amount, desc = '') {
    const c = this.obtenerCuentaPorNumero(numeroCuenta);
    if (!c) throw new Error('Cuenta no encontrada');
    return c.realizarDeposito(amount, desc);
  }

  realizarRetiro(numeroCuenta, amount, desc = '') {
    const c = this.obtenerCuentaPorNumero(numeroCuenta);
    if (!c) throw new Error('Cuenta no encontrada');
    return c.realizarRetiro(amount, desc);
  }

  consultarMovimientos(numeroCuenta) {
    const c = this.obtenerCuentaPorNumero(numeroCuenta);
    if (!c) throw new Error('Cuenta no encontrada');
    return c.consultarMovimientos();
  }

  cambiarContrasena(actual, nueva) {
    if (this.contrasena !== actual) throw new Error('Contraseña actual incorrecta');
    if (!nueva || nueva.length < 4) throw new Error('La nueva contraseña debe tener 4+ caracteres');
    this.contrasena = nueva;
    return true;
  }

  actualizarDatos({ nombre, apellido, direccion, numeroIdentificacion }) {
    if (nombre !== undefined) this.nombre = nombre;
    if (apellido !== undefined) this.apellido = apellido;
    if (direccion !== undefined) this.direccion = direccion;
    if (numeroIdentificacion !== undefined) this.numeroIdentificacion = numeroIdentificacion;
    return true;
  }

  toJSON() {
    return {
      usuario: this.usuario,
      contrasena: this.contrasena,
      nombre: this.nombre,
      apellido: this.apellido,
      direccion: this.direccion,
      numeroIdentificacion: this.numeroIdentificacion,
      rol: this.rol,
      cuentas: this.cuentas.map(c => c.toJSON())
    };
  }

  static fromPlain(obj) {
    const cliente = new Cliente({
      usuario: obj.usuario,
      contrasena: obj.contrasena,
      nombre: obj.nombre,
      apellido: obj.apellido,
      direccion: obj.direccion,
      numeroIdentificacion: obj.numeroIdentificacion,
      rol: obj.rol || 'cliente'
    });
    cliente.cuentas = (obj.cuentas || []).map(c => {
      if (c.tipo === 'Corriente') {
        return CuentaCorriente.fromPlain(c);
      } else {
        return CuentaAhorros.fromPlain(c);
      }
    });
    return cliente;
  }
}

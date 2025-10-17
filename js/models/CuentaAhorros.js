import Cuenta from './Cuenta.js';

export default class CuentaAhorros extends Cuenta {
  constructor(numeroCuenta, saldo = 0) {
    super(numeroCuenta, saldo);
    this.tipo = 'Ahorros';
  }


  realizarRetiro(amount, desc = '') {
    const monto = Number(amount);
    if (!Number.isFinite(monto) || monto <= 0) throw new Error('Monto inválido');
    if (monto > this.saldo) throw new Error('Fondos insuficientes (Cuenta de Ahorros no permite sobregiro).');
    this.saldo = Math.round((this.saldo - monto) * 100) / 100;
    const m = { type: 'Retiro', amount: monto, date: new Date().toISOString(), balanceAfter: this.saldo, desc };
    this.movimientos.push(m);
    return this.saldo;
  }

  toJSON() {
    const base = super.toJSON();
    base.tipo = this.tipo;
    return base;
  }

  static fromPlain(obj) {
    const c = new CuentaAhorros(obj.numeroCuenta, obj.saldo);
    c.movimientos = Array.isArray(obj.movimientos) ? obj.movimientos.slice() : [];
    return c;
  }
}

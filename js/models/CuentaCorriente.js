import Cuenta from './Cuenta.js';

export default class CuentaCorriente extends Cuenta {
  constructor(numeroCuenta, saldo = 0, sobregiroPermitido = 500000) {
    super(numeroCuenta, saldo);
    this.tipo = 'Corriente';
    this.sobregiroPermitido = Number(sobregiroPermitido) || 0;
  }

  realizarRetiro(amount, desc = '') {
    const monto = Number(amount);
    if (!Number.isFinite(monto) || monto <= 0) throw new Error('Monto inválido');
    const disponible = this.saldo + this.sobregiroPermitido;
    if (monto > disponible) throw new Error('Fondos insuficientes (incluyendo sobregiro).');
    this.saldo = Math.round((this.saldo - monto) * 100) / 100;
    const m = { type: 'Retiro', amount: monto, date: new Date().toISOString(), balanceAfter: this.saldo, desc };
    this.movimientos.push(m);
    return this.saldo;
  }

  toJSON() {
    const base = super.toJSON();
    base.tipo = this.tipo;
    base.sobregiroPermitido = this.sobregiroPermitido;
    return base;
  }

  static fromPlain(obj) {
    const c = new CuentaCorriente(obj.numeroCuenta, obj.saldo, obj.sobregiroPermitido || 500000);
    c.movimientos = Array.isArray(obj.movimientos) ? obj.movimientos.slice() : [];
    return c;
  }
}


export default class Cuenta {
  constructor(numeroCuenta, saldo = 0) {
    this.numeroCuenta = String(numeroCuenta);
    this.saldo = Number(saldo) || 0;
    this.movimientos = [];
  }

  consultarSaldo() {
    return this.saldo;
  }

  realizarDeposito(amount, desc = '') {
    const monto = Number(amount);
    if (!Number.isFinite(monto) || monto <= 0) throw new Error('Monto inválido');
    this.saldo = Math.round((this.saldo + monto) * 100) / 100;
    const m = { type: 'Depósito', amount: monto, date: new Date().toISOString(), balanceAfter: this.saldo, desc };
    this.movimientos.push(m);
    return this.saldo;
  }


  realizarRetiro(amount, desc = '') {
    throw new Error('realizarRetiro debe implementarse en la subclase');
  }

  consultarMovimientos() {
    return this.movimientos.slice();
  }

  toJSON() {
    return {
      numeroCuenta: this.numeroCuenta,
      saldo: this.saldo,
      movimientos: this.movimientos.slice()
    };
  }

  static fromPlain(obj) {
    const c = new Cuenta(obj.numeroCuenta, obj.saldo);
    c.movimientos = Array.isArray(obj.movimientos) ? obj.movimientos.slice() : [];
    return c;
  }
}

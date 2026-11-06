# Cajero Virtual – Sistema Bancario Modular

Aplicación web que simula un cajero virtual con gestión de usuarios, cuentas bancarias y transacciones financieras. Desarrollada con **JavaScript (ES6+)** orientado a objetos y una arquitectura modular por capas. Los datos se persisten en `localStorage`, sin necesidad de backend ni base de datos externa.

## Tech stack

| Capa | Tecnologías |
|------|-------------|
| **Lógica** | JavaScript ES6+, módulos nativos (`import`/`export`) |
| **Interfaz** | HTML5, CSS3, Sass (SCSS) |
| **Build** | Vite |
| **Dependencias** | npm |

## Estructura del proyecto

```text
Cajero-Virtual-js/
├── css/                        # Estilos compilados
│   ├── normalize.css           # Reset CSS
│   └── style.css               # Compilado desde Sass
├── js/                         # Código fuente JavaScript
│   ├── models/                 # Capa de Modelo (entidades y lógica de negocio)
│   │   ├── Cliente.js          # Clase Cliente con rol, cuentas y métodos
│   │   ├── Cuenta.js           # Clase base de cuenta bancaria
│   │   ├── CuentaAhorros.js    # Cuenta de ahorros (sin sobregiro)
│   │   ├── CuentaCorriente.js  # Cuenta corriente (con sobregiro)
│   │   └── Storage.js          # Persistencia con localStorage/sessionStorage
│   ├── services/               # Capa de Servicios (lógica de aplicación)
│   │   └── BankService.js      # Login, transacciones, operaciones admin
│   └── ui/                     # Capa de Vista (interfaz de usuario)
│       └── UIController.js     # Navegación dinámica y renderizado del DOM
├── scss/                       # Fuente de estilos Sass
│   ├── _variables.scss
│   ├── _base.scss
│   ├── _components.scss
│   ├── _inputs.scss
│   ├── _tables.scss
│   ├── _layout.scss
│   ├── _alerts.scss
│   ├── _utilities.scss
│   └── style.scss              # Importa todos los parciales
├── index.html
├── package.json
└── README.md
```

## Funcionalidades

- Autenticación con dos roles: **Administrador** y **Cliente**
- **Administrador** — crear usuarios, modificar contraseñas y ajustar saldos
- **Cliente** — consultar saldo, consignaciones, retiros, transferencias, cambio de contraseña e historial de movimientos
- Persistencia en `localStorage` sin backend externo
- Arquitectura modular por capas: Modelo → Servicio → Vista

## Sistema de roles

| Rol | Permisos principales |
|-----|----------------------|
| **Administrador** | Crear usuarios, modificar credenciales, ajustar saldos de cualquier cuenta |
| **Cliente** | Consultar saldo, consignar, retirar, transferir, cambiar contraseña, ver historial |

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/davidbarbilloA/Cajero-Virtual-js.git
cd Cajero-Virtual-js
```

### 2. Instalar dependencias

**Requisitos:** Node.js 18+

```bash
npm install
```

### 3. Servidor de desarrollo (puerto 5173)

```bash
npm run dev
```

App disponible en: `http://localhost:5173`

### Scripts disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo con Vite |
| `npm run sass` | Compila Sass en modo observación, de `scss/` a `css/` (opcional) |

## Usuarios de prueba

| Usuario | Contraseña | Rol |
|---------|------------|-----|
| `admin` | `admin` | Administrador |
| `user` | `1234` | Cliente |

> El cliente `user` se inicializa con una cuenta de ahorros con saldo de **$1.500.000 COP**. Es un proyecto de demostración: las contraseñas se guardan sin cifrar en el navegador, así que no lo uses con datos reales.

## Arquitectura por capas

| Capa | Módulo | Responsabilidad |
|------|--------|-----------------|
| **Modelo** | `js/models/` | Entidades del negocio, lógica de depósitos/retiros, validaciones y serialización |
| **Servicio** | `js/services/BankService.js` | Intermediario entre modelo e interfaz; gestiona auth, transacciones y operaciones admin |
| **Vista** | `js/ui/UIController.js` | Navegación dinámica, renderizado del DOM y eventos según rol |
| **Estilos** | `scss/` | Parciales temáticos compilados en `css/style.css` |

## Autor

- [@davidbarbilloA](https://github.com/davidbarbilloA)

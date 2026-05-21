# Cajero Virtual - Sistema Bancario Modular

Aplicación web que simula un cajero virtual con gestión de usuarios, cuentas bancarias y transacciones financieras, desarrollada con **JavaScript (ES6+)** orientado a objetos y una arquitectura modular por capas.

---

## 👥 Autores

* **Christian David Barbillo Agudelo**

---

## 📝 Descripción: ¿Qué es y para qué es?

El **Cajero Virtual** es un sistema bancario de simulación que permite gestionar operaciones financieras básicas a través de una interfaz web moderna. El sistema cuenta con dos tipos de usuarios:

* **Administrador**: Puede crear nuevos usuarios, modificar credenciales (contraseñas) y ajustar saldos de cuentas bancarias de cualquier cliente registrado.
* **Cliente Normal**: Puede consultar saldos, realizar consignaciones, retiros, transferencias entre cuentas, cambiar su contraseña y consultar el historial de movimientos.

Los datos se persisten en el `localStorage` del navegador, por lo que no requiere un backend o base de datos externa.

---

## 🚀 Ejecución: ¿Cómo lo hago funcionar?

### Prerrequisitos

Antes de ejecutar el proyecto, asegúrate de tener instalado:

* **Node.js** (versión 16 o superior). Puedes verificarlo ejecutando en tu terminal:
  ```bash
  node --version
  ```
* **npm** (se instala automáticamente con Node.js):
  ```bash
  npm --version
  ```

### Instalación de dependencias

Ubicados en la carpeta raíz del proyecto, ejecute:

```bash
npm install
```

### Ejecución del proyecto

Para iniciar el servidor de desarrollo local, ejecute:

```bash
npm run dev
```

Esto levantará un servidor con **Vite** en `http://localhost:5173/`. Abre esa dirección en tu navegador.

### Compilación de estilos Sass (opcional)

Si deseas compilar los estilos Sass de forma independiente, ejecute:

```bash
npm run sass
```

### Usuarios por defecto

El sistema inicializa automáticamente los siguientes usuarios de prueba:

| Usuario | Contraseña | Rol           |
|---------|------------|---------------|
| `admin` | `admin`    | Administrador |
| `user`  | `1234`     | Cliente       |

> [!IMPORTANT]
> El cliente `user` se crea con una cuenta de ahorros con saldo inicial de **$1.500.000 COP**.

---

## 🏛️ Arquitectura: ¿Cómo está hecho?

El proyecto sigue una arquitectura **modular por capas**, separando la lógica de negocio, los servicios de datos y la interfaz de usuario.

### Tecnologías utilizadas

* **JavaScript (ES6+)** — Módulos nativos con `import`/`export`
* **HTML5 / CSS3** — Estructura y presentación
* **Sass (SCSS)** — Preprocesador de estilos para variables, componentes y diseño modular
* **Vite** — Servidor de desarrollo local rápido
* **npm** — Gestión de dependencias y scripts de automatización

### Organización de carpetas y módulos

```
Cajero-Virtual-js/
├── css/                    # Estilos compilados
│   ├── normalize.css       # Reset CSS para compatibilidad entre navegadores
│   └── style.css           # Hoja de estilos compilada desde Sass
├── js/                     # Código fuente JavaScript
│   ├── models/             # Capa de Modelo (datos y lógica de negocio)
│   │   ├── Cliente.js      # Clase Cliente con rol, cuentas y métodos de negocio
│   │   ├── Cuenta.js       # Clase base de cuenta bancaria
│   │   ├── CuentaAhorros.js    # Cuenta de ahorros (sin sobregiro)
│   │   ├── CuentaCorriente.js  # Cuenta corriente (con sobregiro)
│   │   └── Storage.js      # Capa de persistencia con localStorage/sessionStorage
│   ├── services/           # Capa de Servicios (lógica de aplicación)
│   │   └── BankService.js  # Servicio central: login, transacciones, admin
│   └── ui/                 # Capa de Vista (interfaz de usuario)
│       └── UIController.js # Controlador de la interfaz y navegación dinámica
├── scss/                   # Código fuente de estilos Sass
│   ├── _variables.scss     # Variables de colores, tipografía y diseño
│   ├── _base.scss          # Estilos base y reset
│   ├── _components.scss    # Componentes (cards, botones, badges)
│   ├── _inputs.scss        # Estilos de formularios e inputs
│   ├── _tables.scss        # Estilos de tablas
│   ├── _layout.scss        # Grids y estructura general
│   ├── _alerts.scss        # Mensajes de alerta
│   ├── _utilities.scss     # Clases utilitarias
│   └── style.scss          # Archivo principal que importa todos los parciales
├── index.html              # Página principal de la aplicación
├── package.json            # Dependencias y scripts del proyecto
└── README.md               # Este archivo
```

### Descripción de cada capa

* **`js/models/`** — Contiene las clases que representan las entidades del negocio: clientes, cuentas bancarias y el almacenamiento local. Aquí reside la lógica pura de depósitos, retiros, validaciones y serialización de datos.

* **`js/services/`** — Contiene el servicio `BankService` que actúa como intermediario entre la capa de modelo y la interfaz. Gestiona la autenticación, las transacciones, las transferencias y las operaciones administrativas.

* **`js/ui/`** — Contiene el controlador de la interfaz `UIController`, que maneja la navegación dinámica entre vistas, el renderizado del DOM y los eventos de interacción del usuario según su rol.

* **`scss/`** — Archivos fuente de Sass organizados en parciales temáticos que se compilan en un único archivo `css/style.css`.

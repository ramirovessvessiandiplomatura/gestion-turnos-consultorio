# 🏥 Sistema de Gestión de Turnos — Consultorio Dra. Amodeo

> **Trabajo Final Integrador - Ramiro Vessvessian - DNI 42.341.213**  
> Diplomatura en Diseño de Procesos de Negocios con Plataformas Visuales de Automatización e IA Agéntica  
> FCE-UBA · Cohorte 2026

---

## 📋 ¿Qué hace este proyecto?

Transforma la gestión de turnos de un consultorio ginecológico particular —que funcionaba por WhatsApp y llamadas telefónicas, sin registro ni automatización— en un sistema digital con los siguientes componentes:

1. **Portal web de autogestión** *(funcional — Nivel 1)*: las pacientes reservan, consultan y cancelan turnos de forma autónoma.
2. **Bot de Telegram con IA** *(prototipo documentado — Nivel 2)*: blueprint de un agente conversacional con Google Gemini 2.0 Flash, diseñado para responder consultas en lenguaje natural las 24 horas.
3. **Recordatorios automáticos por email** *(prototipo documentado — Nivel 2)*: blueprint del workflow que enviaría emails automáticos diarios a las 9 AM a pacientes con turno al día siguiente.

---

## 🔗 Acceso al sistema

| Componente | Estado | Enlace / Ubicación |
| :--- | :--- | :--- |
| **Portal web de turnos** | ✅ Funcional | 🌐 [bit.ly/4gxEL6O](http://bit.ly/4gxEL6O) |
| **URL completa Apps Script** | ✅ Funcional | 🛠️ [Ver / Copiar Web App de Producción](https://script.google.com/macros/s/AKfycbyrjObgqCOruDlzDBSjpPTQk6Ei6Ih5dDPoN0FTkWipeVGitZvSWCsMiMeNQ8RDv6ZJvA/exec) |
| **Bot de Telegram (n8n Workflow 1)** | 📐 Prototipo JSON | 📂 Ver `n8n_ai_agent_final.json` |
| **Recordatorios diarios (n8n Workflow 2)** | 📐 Prototipo JSON | 📂 Ver `n8n_recordatorios_diarios.json` |

---

## 🏗️ Arquitectura del sistema

![Arquitectura del sistema](arquitectura.jpg)

---

## 📁 Archivos en este repositorio

| Archivo | Descripción |
| :--- | :--- |
| `google_apps_script.js` | Código backend completo del portal web (Google Apps Script) — **funcional** |
| `dashboard.html` | Código frontend del portal web (HTML/CSS/JS) — **funcional** |
| `n8n_ai_agent_final.json` | **Prototipo JSON** del workflow n8n: Bot de Telegram con IA (Gemini 2.0 Flash). Importable en n8n; requiere configurar credenciales propias para activarse |
| `n8n_recordatorios_diarios.json` | **Prototipo JSON** del workflow n8n: Recordatorios automáticos diarios por email. Importable en n8n; requiere credenciales de Google Sheets y Gmail |
| `arquitectura.jpg` | Diagrama visual de la arquitectura completa del sistema: componentes, conexiones y flujo de datos |
| `gestion_turnos_estructura.xlsx` | Estructura del Google Sheets exportada: hojas Usuarios, Turnos y Servicios con datos de ejemplo ficticios |
| `informe_tp.pdf` | Informe académico completo del trabajo final |
| `README.md` | Este archivo |

---

## ⚙️ Herramientas utilizadas

| Herramienta | Rol |
| :--- | :--- |
| **Google Apps Script** | Backend del portal web: autenticación, lógica de negocio, integración con Google Calendar y Gmail |
| **Google Sheets** | Base de datos: usuarios, turnos y catálogo de servicios |
| **Google Calendar API** | Creación automática de eventos de agenda por cada turno |
| **Gmail / MailApp** | Emails de confirmación, recordatorios y alertas de seguridad |
| **n8n** | Motor de automatización: diseñado para orquestar el bot de Telegram y los recordatorios (entregado como prototipo JSON) |
| **Google Gemini 2.0 Flash** | Modelo de IA diseñado para alimentar el agente conversacional del bot |
| **Telegram Bot API** | Canal de comunicación natural con las pacientes |

---

## 🚀 Cómo usar el portal web

1. Accedé a **[http://bit.ly/4gxEL6O](http://bit.ly/4gxEL6O)**
2. Si es tu primera vez: hacé clic en **"Registrarse"** e ingresá tu DNI, contraseña y datos de contacto.
3. Iniciá sesión con tu DNI y contraseña.
4. Desde el panel podés:
   - **Mis Citas**: ver todos tus turnos (activos e histórico)
   - **Agendar Turno**: elegir servicio, fecha y horario disponible
   - **Mi Perfil**: actualizar datos personales o cambiar contraseña

> ℹ️ El consultorio **no trabaja con obras sociales**. Solo consultas particulares.

---

## 🤖 Diseño del bot de Telegram *(prototipo)*

> 📐 **Este componente se entrega como prototipo JSON documentado**, no como sistema en producción. El archivo `n8n_ai_agent_final.json` puede importarse en cualquier instancia de n8n para ver su arquitectura y configurarlo con credenciales propias.

**¿Qué haría el bot una vez activado?**

1. La paciente inicia la conversación en Telegram con un saludo natural.
2. El bot (AI Agent con Gemini 2.0 Flash) pide el **DNI** para verificar identidad.
3. En la primera interacción, la paciente **vincula su cuenta** con su contraseña del portal web.
4. Una vez vinculada, puede preguntar en lenguaje natural:
   - *"¿Cuáles son mis turnos?"*
   - *"Quiero cancelar mi turno del viernes"*
   - *"¿Tengo algo agendado este mes?"*

**Herramientas (Tools) configuradas en el agente:**

| Tool | Función |
| :--- | :--- |
| `buscarPaciente` | Verifica si la paciente existe en el sistema por DNI |
| `vincularTelegram` | Vincula el chat_id de Telegram con el perfil de la paciente |
| `listarCitas` | Devuelve los turnos activos de la paciente |
| `cancelarTurno` | Cancela un turno previa confirmación explícita |

> ⚠️ El bot **no puede crear turnos nuevos**. Esa acción se realiza exclusivamente desde el portal web.

---

## 📧 Recordatorios automáticos *(prototipo)*

> 📐 **Este componente se entrega como prototipo JSON documentado** (`n8n_recordatorios_diarios.json`). Describe el flujo completo y puede activarse en cualquier instancia de n8n configurando las credenciales de Google Sheets y Gmail.

**¿Qué haría el workflow una vez activado?**

Todos los días a las **9:00 AM**, el workflow leería la hoja `Turnos` del Google Sheet, filtraría los turnos del día siguiente con estado activo, y enviaría a cada paciente un email HTML con:

- Fecha y hora del turno
- Servicio agendado
- Modalidad (presencial o virtual) con link de Google Meet si corresponde
- Indicaciones para cancelar con anticipación

---

## 🗄️ Gestión de servicios y precios

Los precios y servicios del consultorio se gestionan desde la hoja **"Servicios"** del Google Sheet, con columnas:

| Columna | Descripción |
| :--- | :--- |
| `Codigo` | Identificador interno del servicio (ej: `consulta_rutina`) |
| `Nombre` | Nombre que verá la paciente |
| `Duracion` | Duración en minutos |
| `Precio` | Precio en pesos ARS |
| `Preparacion` | Instrucciones previas para la paciente |
| `Virtual_Admitido` | TRUE si el servicio puede hacerse de forma virtual |

**Para cambiar un precio o agregar un servicio nuevo: solo editás esa hoja. No hace falta tocar código.**

---

## 🔧 Descripción de los prototipos JSON de n8n

Los archivos JSON son **blueprints completos** de los workflows, listos para ser importados en cualquier instancia de n8n. Documentan la arquitectura de nodos, la lógica de decisión y las conexiones entre componentes.

### Workflow 1 — Bot de Telegram con IA (`n8n_ai_agent_final.json`)

**Nodos principales:**
- `Telegram Trigger`: recibe mensajes entrantes de la paciente
- `AI Agent`: orquesta la conversación con lógica de Gemini 2.0 Flash
- `Google Gemini Chat Model`: sub-nodo LLM conectado al AI Agent
- `Window Buffer Memory`: sub-nodo de memoria de conversación por `chat_id`
- `Tool: buscarPaciente / vincularTelegram / listarCitas / cancelarTurno`: sub-nodos HTTP que consultan la API de Apps Script
- `Enviar a Telegram`: devuelve la respuesta del agente a la paciente

**Para activarlo**, se necesitaría: credencial de Telegram Bot + API Key de Google AI Studio + URL del Apps Script.

### Workflow 2 — Recordatorios diarios (`n8n_recordatorios_diarios.json`)

**Nodos principales:**
- `Cron 9 AM`: disparador programado todos los días a las 9:00 AM
- `Leer Turnos`: lee la hoja `Turnos` del Google Sheet
- `Filtrar Turnos de Mañana`: código JavaScript que filtra por fecha y estado
- `Enviar Email Recordatorio`: envía email HTML personalizado por cada turno encontrado

**Para activarlo**, se necesitaría: credencial de Google Sheets OAuth2 + credencial de Gmail OAuth2.

---

## 📝 Notas técnicas

### ¿Por qué no está en Vercel o Netlify?

El portal web utiliza `google.script.run`, una API propietaria de Google Apps Script que **solo funciona cuando el HTML es servido desde el dominio de Google Apps Script** (`*.googleusercontent.com`). Desplegar en Netlify o Vercel requeriría reescribir completamente la capa de comunicación cliente-servidor. Se termino utilizando **bit.ly** para acortar la URL de Apps Script.

### ¿Por qué no se usó Dify Cloud?

Inicialmente se intentó integrar Dify Cloud como motor del bot de Telegram. El problema técnico fue que los agentes de Dify en modo "Agent" **no soportan respuesta sincrónica (blocking)**; solo funcionan con streaming SSE (Server-Sent Events). Este formato de respuesta fragmentada es incompatible con el nodo HTTP Request de n8n, que espera un JSON válido. Tras múltiples intentos de parseo sin éxito, se optó por el AI Agent nativo de n8n + Gemini 2.0 Flash, que resultó más simple, más estable y sin dependencias externas adicionales.

### Seguridad

- Las contraseñas se almacenan únicamente como **hash SHA-256** irrecuperable.
- El bot de Telegram solo accede a datos de la paciente que se ha autenticado mediante DNI + contraseña del portal.
- Todos los datos residen en **Google Workspace** bajo control del consultorio.

---

## 🔄 Proceso: antes vs. ahora

| Dimensión | Antes | Rediseño propuesto | Estado |
| :--- | :--- | :--- | :--- |
| **Canal** | WhatsApp / Teléfono | Portal web de autogestión | ✅ Funcional |
| **Disponibilidad** | Horario de atención | 24/7 via portal web | ✅ Funcional |
| **Registro de turnos** | Calendario físico / mental | Google Sheets centralizado | ✅ Funcional |
| **Confirmaciones** | Verbal / por mensaje | Email automático con todos los detalles | ✅ Funcional |
| **Información de preparación** | Verbal (si se recordaba) | Incluida en el email de confirmación | ✅ Funcional |
| **Cambio de precios** | No había sistema | Editar una celda en Google Sheets | ✅ Funcional |
| **Recordatorios** | Manual (o ninguno) | Workflow n8n: email automático a las 9 AM | 📐 Prototipo |
| **Consultas por Telegram** | No existía | Bot IA con Gemini 2.0 Flash (lenguaje natural) | 📐 Prototipo |

---

## 📬 Contacto

**Nombre Completo**: Ramiro Vessvessian
**Mail**: 40VE42341213@campus.economicas.uba.ar

Proyecto desarrollado como Trabajo Final de la **Diplomatura en Diseño de Procesos de Negocios con Plataformas Visuales de Automatización e IA Agéntica — FCE-UBA — Cohorte 2026**.

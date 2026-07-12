/**
 * SISTEMA DE GESTIÓN DE TURNOS - BACKEND GOOGLE APPS SCRIPT (Versión Seguridad Extendida)
 * Proyecto Final Diplomatura FCE-UBA
 * Dra. Amodeo - Consultorio Ginecológico
 */

// Estructura de Servicios, Precios, Duraciones y Preparaciones (según PDF)
const SERVICIOS = {
  "primera_vez": {
    nombre: "Consulta de Primera Vez / Asesoramiento (Consulta General)",
    duracion: 40,
    precio: 35000,
    preparacion: "No requiere preparación física. Se recomienda anotar previamente dudas o antecedentes médicos familiares."
  },
  "consulta_rutina": {
    nombre: "Consulta de Control Anual (Rutina)",
    duracion: 30,
    precio: 30000,
    preparacion: "Traer estudios del año anterior (ecografías, mamografías). Idealmente no estar menstruando."
  },
  "pap_colpo": {
    nombre: "Toma de Papanicolaou (Pap) + Colposcopía",
    duracion: 20,
    precio: 40000,
    preparacion: "Fundamental: No estar menstruando. Suspender relaciones sexuales, óvulos, cremas vaginales y duchas higiénicas 48 horas antes."
  },
  "colocacion_diu": {
    nombre: "Colocación de DIU / SIU",
    duracion: 30,
    precio: 60000,
    preparacion: "Se recomienda hacerlo durante los días de menstruación (el cuello del útero está más dilatado y se descarta embarazo). Traer el dispositivo comprado."
  },
  "ecografia": {
    nombre: "Ecografía Transvaginal o Ginecológica",
    duracion: 20,
    precio: 50000,
    preparacion: "Transvaginal: Vejiga completamente vacía. Pelviana ordinaria: Tomar 1 litro de agua una hora antes y no orinar (vejiga llena)."
  },
  "post_quirurgico": {
    nombre: "Control Post-Quirúrgico o Retiro de Puntos",
    duracion: 15,
    precio: 30000,
    preparacion: "Concurrir con ropa cómoda y órdenes médicas previas si las tuviera."
  }
};

/**
 * Lee los servicios desde la hoja "Servicios" del Google Sheet.
 * Columnas: Codigo | Nombre | Duracion | Precio | Preparacion | Virtual_Admitido
 * Si la hoja está vacía o hay un error, devuelve el objeto SERVICIOS hardcodeado como fallback.
 */
function getServiciosDesdeSheet() {
  try {
    const sheet = getSheetByName("Servicios");
    const data = sheet.getDataRange().getValues();
    const servicios = {};
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[0]) continue; // Ignorar filas vacías
      servicios[String(row[0]).trim()] = {
        nombre:        String(row[1] || '').trim(),
        duracion:      Number(row[2]) || 30,
        precio:        Number(row[3]) || 0,
        preparacion:   String(row[4] || 'Sin preparación especial.').trim(),
        virtualAdmitido: row[5] === true || String(row[5]).toUpperCase() === 'TRUE' || String(row[5]) === '1'
      };
    }
    // Si la hoja no tiene datos, usar fallback hardcodeado
    if (Object.keys(servicios).length === 0) {
      Logger.log('Hoja Servicios vacía, usando fallback hardcodeado.');
      return SERVICIOS;
    }
    return servicios;
  } catch (e) {
    Logger.log('Error leyendo hoja Servicios: ' + e.toString());
    return SERVICIOS; // Fallback ante cualquier error
  }
}

/**
 * Expone los servicios al frontend (dashboard.html).
 * Llamado por google.script.run.getServiciosParaWeb() desde el navegador.
 */
function getServiciosParaWeb() {
  return getServiciosDesdeSheet();
}

/**
 * Sirve la página web principal (dashboard.html)
 */
function doGet(e) {
  return HtmlService.createTemplateFromFile('dashboard')
    .evaluate()
    .setTitle('Portal de Turnos - Dra. Amodeo')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Helper para limpiar el DNI y evitar inconsistencias en formatos
 */
function cleanDNI(val) {
  if (!val) return "";
  let str = String(val).trim();
  str = str.split('.')[0]; // quitar decimales
  return str.replace(/[^0-9]/g, "");
}

/**
 * Formatea robustamente valores de fecha provenientes de celdas de Sheets
 * Devuelve siempre una cadena "YYYY-MM-DD"
 */
function formatCellDate(cellValue) {
  if (cellValue instanceof Date) {
    const year = cellValue.getFullYear();
    const month = String(cellValue.getMonth() + 1).padStart(2, '0');
    const day = String(cellValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const str = String(cellValue).trim();
  if (str.includes("GMT") || str.includes("00:00:00")) {
    try {
      const d = new Date(str);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch(e) {}
  }
  return str;
}

/**
 * Formatea robustamente celdas de hora de Sheets a "HH:MM"
 */
function formatCellTime(cellValue) {
  if (cellValue instanceof Date) {
    const hours = String(cellValue.getHours()).padStart(2, '0');
    const minutes = String(cellValue.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  const str = String(cellValue).trim();
  if (str.includes(":") && str.length >= 5) {
    const match = str.match(/(\d{2}):(\d{2})/);
    if (match) {
      return `${match[1]}:${match[2]}`;
    }
  }
  return str;
}

/**
 * Encripta la contraseña usando SHA-256
 */
function hashPassword(password) {
  const rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password, Utilities.Charset.UTF_8);
  let hash = "";
  for (let i = 0; i < rawHash.length; i++) {
    let byteValue = rawHash[i];
    if (byteValue < 0) byteValue += 256;
    let byteString = byteValue.toString(16);
    if (byteString.length == 1) byteString = "0" + byteString;
    hash += byteString;
  }
  return hash;
}

/**
 * Helper para obtener las hojas de cálculo
 */
function getSheetByName(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (name === "Usuarios") {
      sheet.appendRow(["DNI", "Password_Hash", "Nombre", "Apellido", "Email", "Telefono", "Telegram_Chat_ID"]);
    } else if (name === "Turnos") {
      sheet.appendRow(["ID_Turno", "DNI", "Nombre_Paciente", "Email", "Fecha", "Hora", "Servicio", "Precio", "Modalidad", "Link_Meet", "Motivo", "Estado"]);
    }
  }
  return sheet;
}

/**
 * REGISTRO
 */
function registrarUsuario(dni, password, nombre, apellido, email, telefono) {
  try {
    const sheet = getSheetByName("Usuarios");
    const data = sheet.getDataRange().getValues();
    const cleanedDni = cleanDNI(dni);
    const targetEmail = email.trim();
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][0]) === cleanedDni) {
        return { success: false, message: "El DNI ya se encuentra registrado." };
      }
    }
    
    const passwordHash = hashPassword(password);
    sheet.appendRow([cleanedDni, passwordHash, nombre, apellido, targetEmail, telefono, ""]);
    
    enviarCorreoBienvenida(targetEmail, nombre);
    
    return { success: true, message: "Usuario registrado con éxito." };
  } catch (error) {
    return { success: false, message: "Error al registrar: " + error.toString() };
  }
}

/**
 * LOGIN: Valida credenciales
 */
function loginUsuario(dni, password) {
  try {
    const sheet = getSheetByName("Usuarios");
    const data = sheet.getDataRange().getValues();
    const cleanedDni = cleanDNI(dni);
    const passwordHash = hashPassword(password);
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][0]) === cleanedDni && data[i][1].toString() === passwordHash) {
        return {
          success: true,
          usuario: {
            dni: cleanedDni,
            nombre: data[i][2],
            apellido: data[i][3],
            email: data[i][4],
            telefono: data[i][5],
            telegramLinked: data[i][6] !== ""
          }
        };
      }
    }
    return { success: false, message: "DNI o contraseña incorrectos." };
  } catch (error) {
    return { success: false, message: "Error en el inicio de sesión: " + error.toString() };
  }
}

/**
 * ACTUALIZAR DATOS DE USUARIO: Actualiza perfil y propaga a la tabla de Turnos
 */
function actualizarDatosUsuario(dni, nombre, apellido, email, telefono) {
  try {
    const sheet = getSheetByName("Usuarios");
    const data = sheet.getDataRange().getValues();
    const cleanedDni = cleanDNI(dni);
    let rowIdx = -1;
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][0]) === cleanedDni) {
        rowIdx = i + 1;
        break;
      }
    }
    
    if (rowIdx === -1) return { success: false, message: "Usuario no encontrado." };
    
    // Actualizar en Usuarios
    sheet.getRange(rowIdx, 3).setValue(nombre);
    sheet.getRange(rowIdx, 4).setValue(apellido);
    sheet.getRange(rowIdx, 5).setValue(email.trim());
    sheet.getRange(rowIdx, 6).setValue(telefono);
    
    // Propagar cambios a la tabla de Turnos (Actualizar nombre y email en todas sus citas)
    const turnosSheet = getSheetByName("Turnos");
    const turnosData = turnosSheet.getDataRange().getValues();
    for (let j = 1; j < turnosData.length; j++) {
      if (cleanDNI(turnosData[j][1]) === cleanedDni) {
        turnosSheet.getRange(j + 1, 3).setValue(nombre + " " + apellido);
        turnosSheet.getRange(j + 1, 4).setValue(email.trim());
      }
    }
    
    return { 
      success: true, 
      message: "Tus datos personales fueron actualizados correctamente.",
      usuario: {
        dni: cleanedDni,
        nombre: nombre,
        apellido: apellido,
        email: email.trim(),
        telefono: telefono
      }
    };
  } catch (error) {
    return { success: false, message: "Error al actualizar datos: " + error.toString() };
  }
}

/**
 * CAMBIAR CONTRASEÑA
 */
function cambiarPasswordUsuario(dni, actualPass, nuevaPass) {
  try {
    const sheet = getSheetByName("Usuarios");
    const data = sheet.getDataRange().getValues();
    const cleanedDni = cleanDNI(dni);
    const actualHash = hashPassword(actualPass);
    let rowIdx = -1;
    let email = "";
    let nombre = "";
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][0]) === cleanedDni) {
        if (data[i][1].toString() !== actualHash) {
          return { success: false, message: "La contraseña actual es incorrecta." };
        }
        rowIdx = i + 1;
        email = data[i][4];
        nombre = data[i][2];
        break;
      }
    }
    
    if (rowIdx === -1) return { success: false, message: "Usuario no encontrado." };
    
    const nuevoHash = hashPassword(nuevaPass);
    sheet.getRange(rowIdx, 2).setValue(nuevoHash);
    
    enviarAlertaSeguridadPassword(email, nombre);
    
    return { success: true, message: "Contraseña actualizada con éxito." };
  } catch (error) {
    return { success: false, message: "Error al cambiar contraseña: " + error.toString() };
  }
}

/**
 * RECUPERAR CONTRASEÑA
 */
function recuperarPassword(dni, email) {
  try {
    const sheet = getSheetByName("Usuarios");
    const data = sheet.getDataRange().getValues();
    const cleanedDni = cleanDNI(dni);
    const targetEmail = email.trim().toLowerCase();
    let rowIdx = -1;
    let nombre = "";
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][0]) === cleanedDni && data[i][4].toString().trim().toLowerCase() === targetEmail) {
        rowIdx = i + 1;
        nombre = data[i][2];
        break;
      }
    }
    
    if (rowIdx === -1) {
      return { success: false, message: "No coincide el DNI con el email ingresado." };
    }
    
    const tempPassword = Math.floor(100000 + Math.random() * 900000).toString();
    const tempHash = hashPassword(tempPassword);
    sheet.getRange(rowIdx, 2).setValue(tempHash);
    
    const subject = "Contraseña Temporal - Dra. Amodeo";
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
        <h2 style="color: #d1517a;">Contraseña Temporal</h2>
        <p>Hola ${nombre}, generamos una clave temporal de acceso:</p>
        <div style="background: #f1f2f6; padding: 12px; text-align: center; font-size: 20px; font-weight: bold; letter-spacing: 2px; margin: 15px 0; border-radius: 8px;">
          ${tempPassword}
        </div>
        <p>Usá este código para ingresar. Por seguridad, la web te solicitará cambiarla inmediatamente tras el login.</p>
      </div>
    `;
    MailApp.sendEmail({ to: targetEmail, subject: subject, htmlBody: htmlBody });
    return { success: true, message: "Se envió una contraseña temporal a tu email." };
  } catch (error) {
    return { success: false, message: "Error al recuperar: " + error.toString() };
  }
}

/**
 * CONSULTAR DISPONIBILIDAD
 */
function obtenerHorasOcupadas(fecha) {
  try {
    const sheet = getSheetByName("Turnos");
    const data = sheet.getDataRange().getValues();
    const horasOcupadas = [];
    const targetFecha = formatCellDate(fecha);
    
    for (let i = 1; i < data.length; i++) {
      const filaFecha = formatCellDate(data[i][4]);
      const filaEstado = data[i][11].toString();
      if (filaFecha === targetFecha && filaEstado !== "Cancelado") {
        horasOcupadas.push(formatCellTime(data[i][5]));
      }
    }
    return { success: true, horasOcupadas: horasOcupadas };
  } catch (error) {
    return { success: false, message: "Error al sincronizar horas: " + error.toString() };
  }
}

/**
 * AGENDAR TURNO
 */
function crearTurno(dni, nombrePaciente, emailPaciente, fecha, hora, codigoServicio, modalidad, motivo) {
  try {
    // Leer servicios desde la hoja (con fallback al objeto hardcodeado)
    const todosLosServicios = getServiciosDesdeSheet();
    const servicio = todosLosServicios[codigoServicio];
    if (!servicio) return { success: false, message: "Servicio no válido." };

    const targetFecha = formatCellDate(fecha);
    const targetHora = formatCellTime(hora);

    const sheet = getSheetByName("Turnos");
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (formatCellDate(data[i][4]) === targetFecha && formatCellTime(data[i][5]) === targetHora && data[i][11].toString() !== "Cancelado") {
        return { success: false, message: "Este horario ya se encuentra ocupado. Por favor, selecciona otro." };
      }
    }

    const cleanedDni = cleanDNI(dni);
    const fechaInicioStr = targetFecha + "T" + targetHora + ":00";
    const fechaInicio = new Date(fechaInicioStr);
    const fechaFin = new Date(fechaInicio.getTime() + servicio.duracion * 60 * 1000);
    
    let eventId = "";
    let meetLink = "";
    const modalidadReal = (codigoServicio === "primera_vez") ? modalidad : "Presencial";

    const resource = {
      summary: "Cita: " + servicio.nombre + " - " + nombrePaciente,
      description: "Paciente DNI: " + cleanedDni + "\nMotivo: " + motivo + "\nPreparación: " + servicio.preparacion,
      start: { dateTime: fechaInicio.toISOString() },
      end: { dateTime: fechaFin.toISOString() },
      attendees: [{ email: emailPaciente }]
    };

    if (modalidadReal === "Virtual") {
      resource.conferenceData = {
        createRequest: {
          requestId: Math.random().toString(36).substring(2, 15),
          conferenceSolutionKey: { type: "hangoutsMeet" }
        }
      };
    }

    const event = Calendar.Events.insert(resource, "primary", { 
      sendUpdates: "none", 
      conferenceDataVersion: 1 
    });
    
    eventId = event.id;
    if (modalidadReal === "Virtual" && event.conferenceData && event.conferenceData.entryPoints) {
      meetLink = event.conferenceData.entryPoints[0].uri;
    }

    sheet.appendRow([
      eventId,
      cleanedDni,
      nombrePaciente,
      emailPaciente,
      targetFecha,
      targetHora,
      servicio.nombre,
      servicio.precio,
      modalidadReal,
      meetLink,
      motivo,
      "Reservado"
    ]);

    enviarCorreoConfirmacion(emailPaciente, nombrePaciente, targetFecha, targetHora, servicio, modalidadReal, meetLink);

    return { success: true, message: "Turno agendado con éxito.", eventId: eventId };
  } catch (error) {
    return { success: false, message: "Error al crear el turno: " + error.toString() };
  }
}

/**
 * REPROGRAMAR TURNO
 */
function reprogramarTurno(idTurno, nuevaFecha, nuevaHora) {
  try {
    const sheet = getSheetByName("Turnos");
    const data = sheet.getDataRange().getValues();
    let rowIdx = -1;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0].toString() === idTurno.toString()) {
        rowIdx = i + 1;
        break;
      }
    }
    
    if (rowIdx === -1) return { success: false, message: "Turno no encontrado." };
    
    const targetFecha = formatCellDate(nuevaFecha);
    const targetHora = formatCellTime(nuevaHora);

    for (let i = 1; i < data.length; i++) {
      if (formatCellDate(data[i][4]) === targetFecha && formatCellTime(data[i][5]) === targetHora && data[i][11].toString() !== "Cancelado" && data[i][0].toString() !== idTurno.toString()) {
        return { success: false, message: "El nuevo horario ya está ocupado por otra cita." };
      }
    }
    
    const servicioNombre = data[rowIdx-1][6].toString();
    let servicio = null;
    const todosLosServicios = getServiciosDesdeSheet();
    for (let key in todosLosServicios) {
      if (todosLosServicios[key].nombre === servicioNombre) {
        servicio = todosLosServicios[key];
        break;
      }
    }
    if (!servicio) servicio = { duracion: 30, nombre: servicioNombre, precio: 30000, preparacion: "" };

    const fechaInicioStr = targetFecha + "T" + targetHora + ":00";
    const fechaInicio = new Date(fechaInicioStr);
    const fechaFin = new Date(fechaInicio.getTime() + servicio.duracion * 60 * 1000);

    try {
      const event = Calendar.Events.get("primary", idTurno);
      event.start = { dateTime: fechaInicio.toISOString() };
      event.end = { dateTime: fechaFin.toISOString() };
      Calendar.Events.update(event, "primary", idTurno, { sendUpdates: "none" });
    } catch (e) {
      Logger.log("Error al reprogramar en calendar: " + e.toString());
    }

    sheet.getRange(rowIdx, 5).setValue(targetFecha);
    sheet.getRange(rowIdx, 6).setValue(targetHora);
    sheet.getRange(rowIdx, 12).setValue("Reservado");
    
    const emailPaciente = data[rowIdx-1][3];
    const nombrePaciente = data[rowIdx-1][2];
    const modalidad = data[rowIdx-1][8];
    const meetLink = data[rowIdx-1][9];
    
    enviarCorreoReprogramacion(emailPaciente, nombrePaciente, targetFecha, targetHora, servicio, modalidad, meetLink);

    return { success: true, message: "Turno reprogramado con éxito." };
  } catch (error) {
    return { success: false, message: "Error al reprogramar: " + error.toString() };
  }
}

/**
 * OBTENER TURNOS
 */
function obtenerTurnosPaciente(dni) {
  try {
    const sheet = getSheetByName("Turnos");
    const data = sheet.getDataRange().getValues();
    const turnos = [];
    const cleanedDni = cleanDNI(dni);
    
    for (let i = 1; i < data.length; i++) {
      if (cleanDNI(data[i][1]) === cleanedDni) {
        const fechaLimpia = formatCellDate(data[i][4]);
        const horaLimpia = formatCellTime(data[i][5]);
        let estado = data[i][11].toString();

        // Si el turno ya pasó y no fue cancelado, mostrarlo como "Realizado"
        if (estado !== "Cancelado") {
          const partes = fechaLimpia.split("/"); // DD/MM/YYYY
          if (partes.length === 3) {
            const fechaHoraTurno = new Date(partes[2] + "-" + partes[1] + "-" + partes[0] + "T" + horaLimpia + ":00");
            if (!isNaN(fechaHoraTurno.getTime()) && fechaHoraTurno < new Date()) {
              estado = "Realizado";
            }
          }
        }
        
        turnos.push({
          id: data[i][0].toString(),
          fecha: fechaLimpia,
          hora: horaLimpia,
          servicio: data[i][6].toString(),
          precio: Number(data[i][7]),
          modalidad: data[i][8].toString(),
          meetLink: data[i][9].toString(),
          motivo: data[i][10].toString(),
          estado: estado
        });
      }
    }
    
    turnos.sort((a, b) => {
      const toMs = (t) => { const p = t.fecha.split("/"); return new Date(p[2]+"-"+p[1]+"-"+p[0]+"T"+t.hora+":00").getTime(); };
      return toMs(b) - toMs(a);
    });
    return { success: true, turnos: turnos };
  } catch (error) {
    return { success: false, message: "Error al obtener turnos: " + error.toString() };
  }
}

/**
 * CANCELAR TURNO
 */
function cancelarTurno(idTurno) {
  try {
    try {
      Calendar.Events.remove("primary", idTurno, { sendUpdates: "none" });
    } catch (e) {
      Logger.log("El evento no existía en Google Calendar.");
    }
    
    const sheet = getSheetByName("Turnos");
    const data = sheet.getDataRange().getValues();
    let rowUpdated = false;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0].toString() === idTurno.toString()) {
        sheet.getRange(i + 1, 12).setValue("Cancelado");
        rowUpdated = true;
        
        const emailPaciente = data[i][3];
        const nombrePaciente = data[i][2];
        const fechaLimpia = formatCellDate(data[i][4]);
        const horaLimpia = formatCellTime(data[i][5]);
        const servicio = data[i][6].toString();
        
        enviarCorreoCancelacion(emailPaciente, nombrePaciente, fechaLimpia, horaLimpia, servicio);
        break;
      }
    }
    
    if (rowUpdated) {
      return { success: true, message: "Turno cancelado correctamente." };
    } else {
      return { success: false, message: "No se encontró el turno." };
    }
  } catch (error) {
    return { success: false, message: "Error al cancelar: " + error.toString() };
  }
}

/**
 * ENVÍO DE EMAIL: Bienvenida
 */
function enviarCorreoBienvenida(email, nombre) {
  const subject = "¡Te damos la bienvenida! - Consultorio Dra. Amodeo";
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
      <h2 style="color: #d1517a;">¡Hola ${nombre}! Tu registro fue exitoso</h2>
      <p>Tu cuenta ha sido creada en el portal del consultorio de la <b>Dra. Amodeo</b>.</p>
      <p>Desde este momento podés ingresar al portal con tu DNI para:</p>
      <ul>
        <li>Agendar tus turnos médicos particulares (tanto Presenciales como Virtuales).</li>
        <li>Consultar los detalles de preparación previa para cada estudio.</li>
        <li>Reprogramar o cancelar citas de manera autónoma.</li>
      </ul>
      <p>¡Esperamos verte pronto!</p>
    </div>
  `;
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
}

/**
 * ENVÍO DE EMAIL: Alerta Seguridad Contraseña
 */
function enviarAlertaSeguridadPassword(email, nombre) {
  const subject = "Seguridad de tu Cuenta - Contraseña Cambiada - Dra. Amodeo";
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
      <h2 style="color: #d1517a;">Notificación de Seguridad</h2>
      <p>Hola <b>${nombre}</b>,</p>
      <p>Te informamos que la contraseña de acceso a tu portal de turnos ha sido cambiada recientemente con éxito.</p>
      <p style="color: #555;">Si fuiste vos quien realizó esta modificación, podés ignorar este correo tranquilamente. Si no realizaste este cambio, por favor comunicate con el consultorio de inmediato para restablecer el acceso a tu cuenta.</p>
    </div>
  `;
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
}

/**
 * ENVÍO DE EMAIL: Confirmación
 */
function enviarCorreoConfirmacion(email, nombre, fecha, hora, servicio, modalidad, meetLink) {
  const subject = "Confirmación de Turno - Dra. Amodeo";
  let linkSection = "";
  if (modalidad === "Virtual") {
    linkSection = `<p>💻 <b>Enlace de Google Meet para la videollamada:</b> <a href="${meetLink}">${meetLink}</a></p>`;
  } else {
    linkSection = `<p>📍 <b>Modalidad:</b> Presencial (Consultorio Dra. Amodeo)</p>`;
  }

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
      <h2 style="color: #d1517a;">¡Hola ${nombre}! Turno Confirmado</h2>
      <p>Confirmamos el registro de tu cita médica:</p>
      <hr style="border: 0; border-top: 1px solid #eee;">
      <table style="width: 100%;">
        <tr><td style="padding: 6px 0; color:#555;"><b>Servicio:</b></td><td>${servicio.nombre}</td></tr>
        <tr><td style="padding: 6px 0; color:#555;"><b>Fecha:</b></td><td>${formatearFechaLegible(fecha)}</td></tr>
        <tr><td style="padding: 6px 0; color:#555;"><b>Hora:</b></td><td>${hora} hs</td></tr>
        <tr><td style="padding: 6px 0; color:#555;"><b>Valor Consulta:</b></td><td>$${servicio.precio.toLocaleString('es-AR')} ARS (Particular)</td></tr>
      </table>
      <hr style="border: 0; border-top: 1px solid #eee;">
      ${linkSection}
      <div style="background-color: #fff6f8; border-left: 4px solid #d1517a; padding: 12px; margin: 15px 0;">
        <h4 style="margin: 0 0 5px 0; color: #d1517a;">⚠️ Preparación Requerida:</h4>
        <p style="margin: 0; font-size: 14px; color: #555;">${servicio.preparacion}</p>
      </div>
    </div>
  `;
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
}

/**
 * ENVÍO DE EMAIL: Reprogramación
 */
function enviarCorreoReprogramacion(email, nombre, fecha, hora, servicio, modalidad, meetLink) {
  const subject = "Modificación de Turno - Dra. Amodeo";
  let linkSection = "";
  if (modalidad === "Virtual") {
    linkSection = `<p>💻 <b>Nuevo Enlace de Google Meet:</b> <a href="${meetLink}">${meetLink}</a></p>`;
  } else {
    linkSection = `<p>📍 <b>Modalidad:</b> Presencial (Consultorio Dra. Amodeo)</p>`;
  }

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
      <h2 style="color: #d1517a;">Tu turno fue reprogramado</h2>
      <p>Hola ${nombre}, te confirmamos el cambio de horario para tu cita:</p>
      <hr style="border: 0; border-top: 1px solid #eee;">
      <table style="width: 100%;">
        <tr><td style="padding: 6px 0;"><b>Servicio:</b></td><td>${servicio.nombre}</td></tr>
        <tr><td style="padding: 6px 0;"><b>Nueva Fecha:</b></td><td>${formatearFechaLegible(fecha)}</td></tr>
        <tr><td style="padding: 6px 0;"><b>Nueva Hora:</b></td><td>${hora} hs</td></tr>
      </table>
      <hr style="border: 0; border-top: 1px solid #eee;">
      ${linkSection}
    </div>
  `;
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
}

/**
 * ENVÍO DE EMAIL: Cancelación
 */
function enviarCorreoCancelacion(email, nombre, fecha, hora, nombreServicio) {
  const subject = "Cancelación de Turno - Dra. Amodeo";
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; border: 1px solid #eee; padding: 20px; border-radius: 8px;">
      <h2 style="color: #666;">Turno Cancelado</h2>
      <p>Hola ${nombre}, te confirmamos que tu turno para el día <b>${formatearFechaLegible(fecha)}</b> a las <b>${hora} hs</b> (${nombreServicio}) fue cancelado.</p>
    </div>
  `;
  MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
}

function formatearFechaLegible(fechaStr) {
  const cleanDateStr = formatCellDate(fechaStr);
  const partes = cleanDateStr.split("-");
  if (partes.length !== 3) return cleanDateStr;
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

/**
 * API ROUTER PARA EL BOT DE TELEGRAM (n8n)
 * Procesa peticiones HTTP POST externas enviadas por las Tools del Agente de IA.
 */
function doPost(e) {
  try {
    const requestData = JSON.parse(e.postData.contents);
    const action = requestData.action;
    let result = {};
    
    if (action === "buscarPaciente") {
      const dni = requestData.dni;
      const sheet = getSheetByName("Usuarios");
      const data = sheet.getDataRange().getValues();
      const cleanedDni = cleanDNI(dni);
      let found = false;
      for (let i = 1; i < data.length; i++) {
        if (cleanDNI(data[i][0]) === cleanedDni) {
          result = {
            success: true,
            usuario: {
              dni: cleanedDni,
              nombre: data[i][2],
              apellido: data[i][3],
              email: data[i][4],
              telefono: data[i][5],
              telegramLinked: data[i][6] !== ""
              // Se elimina passwordHash de la respuesta por seguridad para que no se exponga al LLM
            }
          };
          found = true;
          break;
        }
      }
      if (!found) {
        result = { success: false, message: "Paciente no registrado en el portal." };
      }
    } else if (action === "vincularTelegram") {
      const dni = requestData.dni;
      const chatId = requestData.chat_id;
      const password = requestData.password; // Nueva contraseña provista desde el chatbot
      const sheet = getSheetByName("Usuarios");
      const data = sheet.getDataRange().getValues();
      const cleanedDni = cleanDNI(dni);
      let rowIdx = -1;
      let savedHash = "";
      
      for (let i = 1; i < data.length; i++) {
        if (cleanDNI(data[i][0]) === cleanedDni) {
          rowIdx = i + 1;
          savedHash = data[i][1].toString(); // Columna 2 (index 1) es Password_Hash
          break;
        }
      }
      
      if (rowIdx !== -1) {
        // Verificar contraseña
        const inputHash = hashPassword(password);
        if (inputHash === savedHash) {
          sheet.getRange(rowIdx, 7).setValue(chatId.toString()); // Telegram_Chat_ID es columna 7
          result = { success: true, message: "Vínculo de Telegram exitoso." };
        } else {
          result = { success: false, message: "Contraseña incorrecta. No se pudo vincular la cuenta." };
        }
      } else {
        result = { success: false, message: "No se pudo vincular, usuario no encontrado." };
      }
    } else if (action === "obtenerTurnos") {
      const dni = requestData.dni;
      result = obtenerTurnosPaciente(dni);
    } else if (action === "cancelarTurno") {
      const idTurno = requestData.id_turno;
      result = cancelarTurno(idTurno);
    } else {
      result = { success: false, message: "Acción no reconocida." };
    }
    
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

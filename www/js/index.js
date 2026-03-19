/* ================================================
   INICIALIZACIÓN Y CONFIGURACIÓN
   ================================================ */

var estadoApp = {
    modalidad: null,
    flujoCamara: null,
    accionPendiente: null,
    datosFormularioPendiente: null
};

document.addEventListener('DOMContentLoaded', inicializarApp, false);

/* Configurar y preparar la aplicación al cargar */
function inicializarApp() {
    estadoApp.modalidad = new bootstrap.Modal(document.getElementById('modalDatos'));
    aplicarDiseñoMinimal();
    vincularEventos();
    actualizarPantallaActividad1();
    mostrarActividad('activity1');
    restaurarUltimaFoto();
}

/* Aplicar estilos visuales y agregar badges a secciones */
function aplicarDiseñoMinimal() {
    var sectionMeta = { activity1: 'Inicio', activity2: 'Registro', activity3: 'Cámara' };
    
    // Agregar badges a cada sección
    document.querySelectorAll('.activity').forEach(function(el) {
        var badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = sectionMeta[el.id] || 'Sección';
        el.insertBefore(badge, el.firstChild);
    });
    
    // Agregar ripple effect a botones
    document.querySelectorAll('.btn').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            crearOndulacion(e, this);
        });
    });
    
    // Mejorar accesibilidad
    document.querySelectorAll('input').forEach(function(el) {
        el.setAttribute('autocomplete', 'off');
    });
}

/* Crear efecto de onda al hacer clic en botones */
function crearOndulacion(e, element) {
    var rect = element.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height);
    var x = e.clientX - rect.left - size / 2;
    var y = e.clientY - rect.top - size / 2;
    
    var ripple = document.createElement('span');
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    ripple.style.position = 'absolute';
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(255, 255, 255, 0.6)';
    ripple.style.pointerEvents = 'none';
    ripple.style.transform = 'scale(0)';
    ripple.style.animation = 'rippleAnimation 0.6s ease-out';
    
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    setTimeout(function() { ripple.remove(); }, 600);
}

/* ================================================
   VÍNCULOS DE EVENTOS
   ================================================ */

/* Conectar botones y campos con sus acciones */
function vincularEventos() {
    var events = {
        'btnIrActividad2': function() { mostrarActividad('activity2'); },
        'btnSalirForm': function() { manejarAccionFormulario('salir'); },
        'btnContinuarForm': function() { manejarAccionFormulario('continuar'); },
        'btnAlternarPassword': alternarVisibilidadContraseña,
        'btnTomarFoto': tomarFoto,
        'btnSalirCamara': function() { detenerWebcam(); mostrarActividad('activity1'); },
        'archivoCamera': alSeleccionarArchivoFallback,
        'btnModalAceptar': manejarAceptarModal,
        'btnModalCancelar': manejarCancelarModal
    };
    Object.keys(events).forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener(id === 'archivoCamera' ? 'change' : 'click', events[id]);
    });
    
    // Agregar validación en tiempo real
    ['nombre', 'correo', 'telefono', 'ciudad'].forEach(function(fieldId) {
        var field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('input', function() {
                validarCampoTiempoReal(fieldId);
            });
            field.addEventListener('blur', function() {
                validarCampoTiempoReal(fieldId);
            });
        }
    });
    
    // Validación de password en tiempo real
    var passwordField = document.getElementById('password');
    if (passwordField) {
        passwordField.addEventListener('input', function() {
            var validation = validarContrasena(this.value);
            establecerValidacionContraseña(validation.valid, validation.message);
        });
    }
}

/* Validar campos mientras el usuario escribe */
function validarCampoTiempoReal(fieldId) {
    var field = document.getElementById(fieldId);
    if (!field.value.trim()) {
        // Si está vacío, remover validación visual
        field.classList.remove('is-valid', 'is-invalid');
        return;
    }
    
    var isValid = false;
    if (fieldId === 'nombre') {
        isValid = validarNombre(field.value.trim());
    } else if (fieldId === 'correo') {
        isValid = esCorreoValido(field.value.trim());
    } else if (fieldId === 'telefono') {
        isValid = esTelefonoValido(field.value.trim());
    } else if (fieldId === 'ciudad') {
        isValid = validarCiudad(field.value.trim());
    }
    
    establecerValidacionCampo(fieldId, isValid);
}

/* ================================================
   NAVEGACIÓN ENTRE PANTALLAS
   ================================================ */

/* Cambiar entre activity1, activity2 y activity3 */
function mostrarActividad(activityId) {
    document.querySelectorAll('.activity').forEach(function(el) {
        el.classList.remove('active');
    });
    
    if (activityId !== 'activity3') detenerWebcam();
    
    var targetActivity = document.getElementById(activityId);
    targetActivity.classList.add('active');
    
    // Actualizar datos en activity1
    if (activityId === 'activity1') {
        actualizarPantallaActividad1();
    }
    
    // Scroll to top con animación suave
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================================================
   MANEJO DE MODALES Y FORMULARIOS
   ================================================ */

/* Procesar acciones del formulario (continuar o salir) */
function manejarAccionFormulario(action) {
    var formData = obtenerDatosFormulario();
    
    // Si es salir, no validar, solo mostrar modal
    if (action === 'salir') {
        estadoApp.accionPendiente = 'salir';
        estadoApp.datosFormularioPendiente = formData;
        mostrarModalDatos(formData);
        return;
    }
    
    // Si es continuar, validar primero
    var validationResult = validarFormulario();
    if (!validationResult.valid) {
        return;
    }
    
    estadoApp.accionPendiente = 'continuar';
    estadoApp.datosFormularioPendiente = formData;
    mostrarModalDatos(formData);
}

/* Aceptar datos comprobados y guardarlos */
function manejarAceptarModal() {
    estadoApp.modalidad.hide();
    
    if (estadoApp.accionPendiente === 'salir') {
        // No guardar datos, solo ir a activity1
        mostrarActividad('activity1');
    } else if (estadoApp.accionPendiente === 'continuar') {
        // Guardar datos en localStorage
        guardarDatosFormulario(estadoApp.datosFormularioPendiente);
        // Limpiar formulario antes de ir a activity3
        limpiarFormulario();
        mostrarActividad('activity3');
    }
}

/* Cerrar modal sin guardar datos */
function manejarCancelarModal() {
    estadoApp.modalidad.hide();
    estadoApp.accionPendiente = null;
    estadoApp.datosFormularioPendiente = null;
}

/* ================================================
   OBTENCIÓN Y MANIPULACIÓN DE DATOS
   ================================================ */

/* Actualizar datos mostrados en Activity1 */
function actualizarPantallaActividad1() {
    var nombre = localStorage.getItem('formNombre') || '-';
    var correo = localStorage.getItem('formCorreo') || '-';
    var telefono = localStorage.getItem('formTelefono') || '-';
    var ciudad = localStorage.getItem('formCiudad') || '-';
    
    document.getElementById('mostrarNombre').textContent = nombre;
    document.getElementById('mostrarCorreo').textContent = correo;
    document.getElementById('mostrarTelefono').textContent = telefono;
    document.getElementById('mostrarCiudad').textContent = ciudad;
}

/* Guardar datos del formulario en localStorage */
function guardarDatosFormulario(formData) {
    localStorage.setItem('formNombre', formData.nombre);
    localStorage.setItem('formCorreo', formData.correo);
    localStorage.setItem('formTelefono', formData.telefono);
    localStorage.setItem('formCiudad', formData.ciudad);
}

/* Limpiar todos los campos del formulario */
function limpiarFormulario() {
    document.getElementById('nombre').value = '';
    document.getElementById('correo').value = '';
    document.getElementById('telefono').value = '';
    document.getElementById('password').value = '';
    document.getElementById('ciudad').value = '';
    
    // Remover clases de validación
    ['nombre', 'correo', 'telefono', 'password', 'ciudad'].forEach(function(fieldId) {
        var field = document.getElementById(fieldId);
        field.classList.remove('is-valid', 'is-invalid');
    });
}

/* Obtener valores actuales de todos los campos del formulario */
function obtenerDatosFormulario() {
    return {
        nombre: document.getElementById('nombre').value.trim(),
        correo: document.getElementById('correo').value.trim(),
        telefono: document.getElementById('telefono').value.trim(),
        password: document.getElementById('password').value,
        ciudad: document.getElementById('ciudad').value.trim()
    };
}

/* Mostrar modal con resumen de datos para confirmar */
function mostrarModalDatos(data) {
    var text = '';
    text += 'Nombre: ' + data.nombre + '\n';
    text += 'Correo: ' + data.correo + '\n';
    text += 'Teléfono: ' + data.telefono + '\n';
    text += 'Contraseña: ' + data.password + '\n';
    text += 'Ciudad: ' + data.ciudad;

    document.getElementById('textoDatos').textContent = text;
    estadoApp.modalidad.show();
}

/* ================================================
   VALIDACIÓN DE FORMULARIOS
   ================================================ */

/* Validar todos los campos del formulario */
function validarFormulario() {
    var formData = obtenerDatosFormulario();
    var isValid = true;

    isValid = establecerValidacionCampo('nombre', validarNombre(formData.nombre)) && isValid;
    isValid = establecerValidacionCampo('correo', esCorreoValido(formData.correo)) && isValid;
    isValid = establecerValidacionCampo('telefono', esTelefonoValido(formData.telefono)) && isValid;
    isValid = establecerValidacionCampo('ciudad', validarCiudad(formData.ciudad)) && isValid;

    var passwordValidation = validarContrasena(formData.password);
    establecerValidacionContraseña(passwordValidation.valid, passwordValidation.message);
    isValid = passwordValidation.valid && isValid;

    return {
        valid: isValid
    };
}

/* Verificar si el nombre es válido (2-50 caracteres) */
function validarNombre(nombre) {
    // Mínimo 2 caracteres, no solo espacios, máximo 50 caracteres
    if (nombre.length < 2 || nombre.length > 50) return false;
    if (/^\s+$/.test(nombre)) return false; // Solo espacios
    return /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s\-']+$/.test(nombre); // Solo letras, espacios, guiones, apóstrofes
}

/* Verificar si la ciudad es válida (2-30 caracteres) */
function validarCiudad(ciudad) {
    // Mínimo 2 caracteres, no solo espacios, máximo 30 caracteres
    if (ciudad.length < 2 || ciudad.length > 30) return false;
    if (/^\s+$/.test(ciudad)) return false; // Solo espacios
    return /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s\-']+$/.test(ciudad); // Similar a nombre
}

/* Aplicar estilos visuales de validación a un campo */
function establecerValidacionCampo(fieldId, valid) {
    var input = document.getElementById(fieldId);
    if (valid) {
        input.classList.remove('is-invalid');
        input.classList.add('is-valid');
    } else {
        input.classList.remove('is-valid');
        input.classList.add('is-invalid');
    }
    return valid;
}

/* Mostrar mensaje de validación de contraseña */
function establecerValidacionContraseña(valid, message) {
    var input = document.getElementById('password');
    var error = document.getElementById('errorPassword');

    error.textContent = message;

    if (valid) {
        input.classList.remove('is-invalid');
        input.classList.add('is-valid');
    } else {
        input.classList.remove('is-valid');
        input.classList.add('is-invalid');
    }
}

/* Mostrar u ocultar contraseña según estado actual */
function alternarVisibilidadContraseña() {
    var input = document.getElementById('password');
    var button = document.getElementById('btnAlternarPassword');

    var isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    button.textContent = isHidden ? 'Ocultar' : 'Ver';
}

/* Validar formato de correo electrónico */
function esCorreoValido(email) {
    // Regex mejorado: valida formato más realista
    var emailRegex = /^[a-zA-Z0-9._%-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) return false;
    if (email.length > 50) return false; // Máximo 50 caracteres
    if (email.split('@').some(part => part.length === 0)) return false; // No vacío antes/después @
    return true;
}

/* Validar formato de número telefónico (10+ dígitos) */
function esTelefonoValido(telefono) {
    // Acepta múltiples formatos: 1234567890, +521234567890, (123) 456-7890, +52 123 456 7890
    var phoneRegex = /^(\+\d{1,3}[\s\-]?)?\(?(\d{3})?[\)\s\-]?(\d{3})[\s\-]?(\d{4})$/;
    if (!phoneRegex.test(telefono)) return false;
    // Extraer solo dígitos y validar que tengan 10 o más
    var soloDigitos = telefono.replace(/\D/g, '');
    return soloDigitos.length >= 10;
}

/* Validar requisitos de contraseña (8-50 caracteres, mayús, minús, número, especial) */
function validarContrasena(password) {
    // Validar longitud
    if (password.length < 8) return { valid: false, message: 'Contraseña: Mínimo 8 caracteres.' };
    if (password.length > 50) return { valid: false, message: 'Contraseña: Máximo 50 caracteres.' };
    
    // Validar mayúscula
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Contraseña: Debe contener mayúscula.' };
    
    // Validar minúscula
    if (!/[a-z]/.test(password)) return { valid: false, message: 'Contraseña: Debe contener minúscula.' };
    
    // Validar número
    if (!/\d/.test(password)) return { valid: false, message: 'Contraseña: Debe contener número.' };
    
    // Validar carácter especial expandido (incluye guiones, puntos, tildes, etc.)
    if (!/[!@#$%^&*\-._~¿?¡á-ú\[\]{}()\/\\|;:'",<>]/.test(password)) {
        return { valid: false, message: 'Contraseña: Debe contener carácter especial (!@#$%^&*-._~).' };
    }
    
    // Detectar secuencias comunes
    if (contieneSecuenciaComun(password)) {
        return { valid: false, message: 'Contraseña: Evita secuencias como abc, 123, qwerty.' };
    }
    
    return { valid: true, message: 'Contraseña válida.' };
}

/* Detectar patrones de teclado comunes en la contraseña */
function contieneSecuenciaComun(str) {
    // Diccionario de secuencias 
    var commonSequences = [
        // Alfabéticas
        'abc', 'bcd', 'cde', 'def', 'efg', 'fgh', 'ghi', 'hij', 'ijk', 'jkl', 'klm', 'lmn', 'mno', 'nop', 'opq', 'pqr', 'qrs', 'rst', 'stu', 'tuv', 'uvw', 'vwx', 'wxy', 'xyz',
        // Inversas
        'zyx', 'yxw', 'xwv', 'wvu', 'vut', 'uts', 'tsr', 'srq', 'rqp', 'qpo', 'pon', 'onm', 'nml', 'mlk', 'lkj', 'kji', 'jih', 'hig', 'ghf', 'fge', 'efd', 'dce', 'cbd', 'bca',
        // Numericas
        '012', '123', '234', '345', '456', '567', '678', '789', '890',
        // Inversas numericas
        '210', '321', '432', '543', '654', '765', '876', '987', '098',
        // Teclado comn
        'qwerty', 'qwert', 'werty', 'asdfgh', 'asdgh', 'zxcvbn', 'zxcvb'
    ];
    
    var lowerStr = str.toLowerCase();
    return commonSequences.some(seq => lowerStr.includes(seq));
}
/* ================================================
   FUNCIONES DE CÁMARA
   ================================================ */

/* Iniciar captura de foto (Cordova o fallback web) */
function tomarFoto() {
    if (navigator.camera) {
        navigator.camera.getPicture(alExitoFoto, alErrorFoto, {
            quality: 60,
            destinationType: Camera.DestinationType.DATA_URL,
            sourceType: Camera.PictureSourceType.CAMERA,
            encodingType: Camera.EncodingType.JPEG,
            mediaType: Camera.MediaType.PICTURE,
            correctOrientation: true,
            targetWidth: 800,
            targetHeight: 800
        });
        return;
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        if (estadoApp.flujoCamara) {
            capturarDeWebcam();
            return;
        }

        iniciarWebcam();
        return;
    }

    document.getElementById('archivoCamera').click();
}

/* Abrir cámara web en el navegador */
function iniciarWebcam() {
    var previstaCamara = document.getElementById('previstaCamara');
    var status = document.getElementById('estadoCamara');

    navigator.mediaDevices.getUserMedia({ video: true })
        .then(function (stream) {
            estadoApp.flujoCamara = stream;
            previstaCamara.srcObject = stream;
            previstaCamara.classList.remove('d-none');
            status.textContent = 'Cámara de PC activa. Presiona Foto nuevamente para capturar.';
        })
        .catch(function () {
            status.textContent = 'No se pudo abrir la cámara de la PC. Se abrirá el selector de archivos.';
            document.getElementById('archivoCamera').click();
        });
}

/* Capturar imagen de la cámara web */
function capturarDeWebcam() {
    var previstaCamara = document.getElementById('previstaCamara');

    if (!estadoApp.flujoCamara || previstaCamara.videoWidth === 0 || previstaCamara.videoHeight === 0) {
        document.getElementById('estadoCamara').textContent = 'La cámara aún no está lista. Intenta de nuevo.';
        return;
    }

    var canvas = document.createElement('canvas');
    canvas.width = previstaCamara.videoWidth;
    canvas.height = previstaCamara.videoHeight;

    var context = canvas.getContext('2d');
    context.drawImage(previstaCamara, 0, 0, canvas.width, canvas.height);

    var dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    guardarYMostrarFoto(dataUrl);
    detenerWebcam();
}

/* Detener la cámara web y limpiar transmisión */
function detenerWebcam() {
    if (!estadoApp.flujoCamara) {
        return;
    }

    var tracks = estadoApp.flujoCamara.getTracks();
    for (var i = 0; i < tracks.length; i++) {
        tracks[i].stop();
    }

    var previstaCamara = document.getElementById('previstaCamara');
    previstaCamara.srcObject = null;
    previstaCamara.classList.add('d-none');
    estadoApp.flujoCamara = null;
}

/* Convertir archivo de URI a Base64 (para Cordova) */
function convertirArchivoUriABase64(fileUri) {
    if (fileUri.startsWith('data:')) return Promise.resolve(fileUri);
    if (fileUri.startsWith('file://')) {
        return fetch(fileUri)
            .then(function(r) { return r.blob(); })
            .then(function(blob) { 
                return new Promise(function(resolve, reject) {
                    var reader = new FileReader();
                    reader.onload = function() { resolve(reader.result); };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            })
            .catch(function() { return fileUri; });
    }
    return Promise.reject(new Error('URI invalido'));
}

/* Procesar foto capturada exitosamente */
function alExitoFoto(imageData) {
    if (imageData.startsWith('data:')) {
        guardarYMostrarFoto(imageData);
        return;
    }
    convertirArchivoUriABase64(imageData)
        .then(guardarYMostrarFoto)
        .catch(function() { guardarYMostrarFoto(imageData); });
}

/* Mostrar mensaje de error en captura de foto */
function alErrorFoto(message) {
    document.getElementById('estadoCamara').textContent = 'No se pudo tomar la foto: ' + message;
}

/* Procesar archivo seleccionado como alternativa a cámara */
function alSeleccionarArchivoFallback(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) {
        return;
    }

    var reader = new FileReader();
    reader.onload = function (loadEvent) {
        var dataUrl = loadEvent.target.result;
        guardarYMostrarFoto(dataUrl);
    };
    reader.readAsDataURL(file);
}

/* Guardar foto en localStorage y mostrarla en Activity3 */
function guardarYMostrarFoto(dataUrl) {
    localStorage.setItem('ultimaFoto', dataUrl);

    var preview = document.getElementById('previstaFoto');
    preview.src = dataUrl;
    preview.classList.remove('d-none');

    document.getElementById('estadoCamara').textContent = 'Foto capturada y guardada en localStorage.';
}

/* Recuperar última foto guardada al cargar la aplicación */
function restaurarUltimaFoto() {
    var lastPhoto = localStorage.getItem('ultimaFoto');
    if (!lastPhoto) {
        return;
    }

    var preview = document.getElementById('previstaFoto');
    preview.src = lastPhoto;
    preview.classList.remove('d-none');
    document.getElementById('estadoCamara').textContent = 'Se cargó la última foto guardada.';
}

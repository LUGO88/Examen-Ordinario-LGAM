const SOAP_URL = 'http://localhost:8000/';
const REST_URL = 'http://localhost:8080/api/cursos';

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    // Simple way to match button styling
    if (tabId === 'alumnos') document.querySelector('nav button:nth-child(1)').classList.add('active');
    else document.querySelector('nav button:nth-child(2)').classList.add('active');
}

// --- LOGICA ALUMNOS (SOAP) ---

async function registrarAlumno(event) {
    event.preventDefault();
    const matricula = document.getElementById('a_matricula').value;
    const nombre = document.getElementById('a_nombre').value;
    const apellido = document.getElementById('a_apellido').value;
    const email = document.getElementById('a_email').value;
    const fnac = document.getElementById('a_fnac').value;

    const xml = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soap="spyne.examples.hello.soap">
       <soapenv:Header/>
       <soapenv:Body>
          <soap:create_alumno>
             <soap:matricula>${matricula}</soap:matricula>
             <soap:nombre>${nombre}</soap:nombre>
             <soap:apellido>${apellido}</soap:apellido>
             <soap:email>${email}</soap:email>
             <soap:fecha_nacimiento>${fnac}</soap:fecha_nacimiento>
          </soap:create_alumno>
       </soapenv:Body>
    </soapenv:Envelope>`;

    const success = await enviarSOAP(xml);
    if (success) {
        document.getElementById('alumnoForm').reset();
    }
}

async function eliminarAlumnos() {
    const matriculasInput = document.getElementById('delete_matriculas').value;
    const matriculas = matriculasInput.split(',').map(s => s.trim()).filter(s => s);
    
    if (matriculas.length === 0) return;

    // Generar tags para lista. Spyne expects <string> elements in the target namespace.
    let items = matriculas.map(m => `<soap:string>${m}</soap:string>`).join('');

    const xml = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soap="spyne.examples.hello.soap">
       <soapenv:Header/>
       <soapenv:Body>
          <soap:delete_alumnos>
             <soap:matriculas>
                ${items}
             </soap:matriculas>
          </soap:delete_alumnos>
       </soapenv:Body>
    </soapenv:Envelope>`;

    enviarSOAP(xml);
}

async function enviarSOAP(xml) {
    const resultBox = document.getElementById('alumnoResult');
    resultBox.style.display = 'block';
    resultBox.innerText = 'Enviando...';

    try {
        const response = await fetch(SOAP_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml',
            },
            body: xml
        });
        const text = await response.text();
        console.log("Respuesta SOAP Raw:", text);

        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(text, "text/xml");
            
            // Try to find the result tag (namespace agnostic)
            const resultTags = xmlDoc.getElementsByTagName("*");
            for (let i = 0; i < resultTags.length; i++) {
                if (resultTags[i].localName.endsWith("Result")) {
                    const resultText = resultTags[i].textContent;
                    resultBox.innerText = resultText;
                    // Return true if it looks like success (doesn't start with Error)
                    return !resultText.trim().startsWith("Error");
                }
            }
            
            // Check for Fault
            const faults = xmlDoc.getElementsByTagName("faultstring");
            if (faults.length > 0) {
                 resultBox.innerText = "Error SOAP: " + faults[0].textContent;
            } else {
                 resultBox.innerText = 'Respuesta recibida (ver consola)';
            }
            return false;

        } catch (parseError) {
            resultBox.innerText = 'Error procesando XML: ' + parseError.message;
            return false;
        }

    } catch (e) {
        resultBox.innerText = 'Error de conexión: ' + e.message;
        return false;
    }
}

// --- LOGICA CURSOS (REST) ---

async function buscarCursos() {
    const nombre = document.getElementById('search_nombre').value;
    const fecha = document.getElementById('search_fecha').value;
    
    let url = `${REST_URL}/search?`;
    if (nombre) url += `nombre=${encodeURIComponent(nombre)}&`;
    if (fecha) url += `fecha=${fecha}&`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        renderCursos(data);
    } catch (e) {
        console.error(e);
        alert("Error buscando cursos");
    }
}

function renderCursos(cursos) {
    const tbody = document.querySelector('#cursosTable tbody');
    tbody.innerHTML = '';
    cursos.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${c.id}</td>
            <td>${c.codigo}</td>
            <td>${c.nombre}</td>
            <td>${c.creditos}</td>
            <td>${c.fechaInicio}</td>
            <td>
                <button onclick='editarCurso(${JSON.stringify(c)})' class="btn-secondary">Editar</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function editarCurso(curso) {
    document.getElementById('c_id').value = curso.id;
    document.getElementById('c_codigo').value = curso.codigo;
    document.getElementById('c_nombre').value = curso.nombre;
    document.getElementById('c_desc').value = curso.descripcion || '';
    document.getElementById('c_creditos').value = curso.creditos;
    document.getElementById('c_fecha').value = curso.fechaInicio;
}

function limpiarCursoForm() {
    document.getElementById('cursoForm').reset();
    document.getElementById('c_id').value = '';
}

async function guardarCurso(event) {
    event.preventDefault();
    const id = document.getElementById('c_id').value;
    
    const curso = {
        codigo: document.getElementById('c_codigo').value,
        nombre: document.getElementById('c_nombre').value,
        descripcion: document.getElementById('c_desc').value,
        creditos: parseInt(document.getElementById('c_creditos').value),
        fechaInicio: document.getElementById('c_fecha').value
    };

    try {
        let res;
        if (id) {
            // Update
            res = await fetch(`${REST_URL}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(curso)
            });
        } else {
            // Create
            res = await fetch(REST_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(curso)
            });
        }
        
        if (res.ok) {
            alert('Curso guardado');
            limpiarCursoForm();
            buscarCursos(); // Refresh list
        } else {
            alert('Error guardando curso');
        }
    } catch (e) {
        alert('Error de red: ' + e.message);
    }
}

// Cargar cursos al inicio
if (document.getElementById('cursos').classList.contains('active')) {
    buscarCursos();
}
// Add listener to load when tab changes
document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.innerText.includes('Cursos')) buscarCursos();
    });
});

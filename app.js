// Clase Tarea
class Tarea {
  constructor(id, descripcion, estado = "pendiente", fechaCreacion = new Date(), fechaLimite = null) {
    this.id = id;
    this.descripcion = descripcion;
    this.estado = estado;
    this.fechaCreacion = fechaCreacion;
    this.fechaLimite = fechaLimite ? new Date(fechaLimite) : null;
  }

  cambiarEstado() {
    this.estado = this.estado === "pendiente" ? "completada" : "pendiente";
  }

  editarDescripcion(nuevaDescripcion) {
    this.descripcion = nuevaDescripcion;
  }
}

// Clase GestorTareas
class GestorTareas {
  constructor() {
    this.tareas = [];
    this.cargarDesdeLocalStorage();
  }

  agregarTarea(descripcion, fechaLimite) {
    const id = Date.now();
    const tarea = new Tarea(id, descripcion, "pendiente", new Date(), fechaLimite);
    this.tareas.push(tarea);
    this.guardarEnLocalStorage();
    return tarea;
  }

  eliminarTarea(id) {
    this.tareas = this.tareas.filter(t => t.id !== id);
    this.guardarEnLocalStorage();
  }

  obtenerTarea(id) {
    return this.tareas.find(t => t.id === id);
  }

  cambiarEstado(id) {
    const tarea = this.obtenerTarea(id);
    if (tarea) {
      tarea.cambiarEstado();
      this.guardarEnLocalStorage();
    }
  }

  editarTarea(id, nuevaDescripcion) {
    const tarea = this.obtenerTarea(id);
    if (tarea) {
      tarea.editarDescripcion(nuevaDescripcion);
      this.guardarEnLocalStorage();
    }
  }

  limpiarTodas() {
    this.tareas = [];
    this.guardarEnLocalStorage();
  }

  guardarEnLocalStorage() {
    const data = this.tareas.map(t => ({
      id: t.id,
      descripcion: t.descripcion,
      estado: t.estado,
      fechaCreacion: t.fechaCreacion.toISOString(),
      fechaLimite: t.fechaLimite ? t.fechaLimite.toISOString() : null
    }));
    localStorage.setItem("taskflow_tareas", JSON.stringify(data));
  }

  cargarDesdeLocalStorage() {
    const data = JSON.parse(localStorage.getItem("taskflow_tareas") || "[]");
    this.tareas = data.map(obj =>
      new Tarea(
        obj.id,
        obj.descripcion,
        obj.estado,
        new Date(obj.fechaCreacion),
        obj.fechaLimite ? new Date(obj.fechaLimite) : null
      )
    );
  }
}

// Instancias y elementos del DOM
const gestor = new GestorTareas();
const form = document.getElementById("task-form");
const descripcionInput = document.getElementById("descripcion");
const fechaLimiteInput = document.getElementById("fechaLimite");
const listaTareas = document.getElementById("lista-tareas");
const notificaciones = document.getElementById("notificaciones");
const btnCargarApi = document.getElementById("btn-cargar-api");
const btnLimpiarTodo = document.getElementById("btn-limpiar-todo");
const inputHint = document.getElementById("input-hint");

// Render inicial
renderizarTareas();
iniciarContadorGlobal();

// EVENTOS Y DOM

// Evento submit para agregar tareas (con retardo setTimeout)
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const descripcion = descripcionInput.value.trim();
  const fechaLimite = fechaLimiteInput.value || null;

  if (descripcion.length < 3) {
    mostrarNotificacion("La descripción debe tener al menos 3 caracteres.", "error");
    return;
  }

  mostrarNotificacion("Agregando tarea...", "info");

  setTimeout(() => {
    gestor.agregarTarea(descripcion, fechaLimite);
    renderizarTareas();
    form.reset();
    mostrarNotificacion("Tarea agregada correctamente.", "info");
  }, 800);
});

// Validación en vivo con keyup
descripcionInput.addEventListener("keyup", () => {
  if (descripcionInput.value.trim().length < 3) {
    inputHint.textContent = "Escribe al menos 3 caracteres para la descripción.";
    inputHint.style.color = "#a13544";
  } else {
    inputHint.textContent = "Descripción válida.";
    inputHint.style.color = "#437a22";
  }
});

// Delegación de eventos para botones de cada tarea
listaTareas.addEventListener("click", (e) => {
  const btn = e.target;
  const li = btn.closest(".task-item");
  if (!li) return;
  const id = Number(li.dataset.id);

  if (btn.matches(".btn-completar")) {
    gestor.cambiarEstado(id);
    renderizarTareas();
  }

  if (btn.matches(".btn-eliminar")) {
    gestor.eliminarTarea(id);
    renderizarTareas();
  }

  if (btn.matches(".btn-editar")) {
    const nuevaDescripcion = prompt("Editar descripción de la tarea:");
    if (nuevaDescripcion && nuevaDescripcion.trim().length >= 3) {
      gestor.editarTarea(id, nuevaDescripcion.trim());
      renderizarTareas();
    } else if (nuevaDescripcion !== null) {
      mostrarNotificacion("La descripción debe tener al menos 3 caracteres.", "error");
    }
  }
});

// mouseover para resaltar tarea
listaTareas.addEventListener("mouseover", (e) => {
  const li = e.target.closest(".task-item");
  if (li) {
    li.classList.add("highlight");
  }
});

listaTareas.addEventListener("mouseout", (e) => {
  const li = e.target.closest(".task-item");
  if (li) {
    li.classList.remove("highlight");
  }
});

// Botón para cargar tareas desde API (fetch)
btnCargarApi.addEventListener("click", async () => {
  try {
    mostrarNotificacion("Cargando tareas de la API...", "info");
    const respuesta = await fetch("https://jsonplaceholder.typicode.com/todos?_limit=3");
    if (!respuesta.ok) {
      throw new Error("Error al obtener datos de la API");
    }
    const datos = await respuesta.json();
    datos.forEach(item => {
      gestor.agregarTarea(`[API] ${item.title}`, null);
    });
    renderizarTareas();
    mostrarNotificacion("Tareas de la API cargadas correctamente.", "info");
  } catch (error) {
    console.error(error);
    mostrarNotificacion("No se pudieron cargar tareas desde la API.", "error");
  }
});

// Botón para eliminar todas las tareas
btnLimpiarTodo.addEventListener("click", () => {
  if (confirm("¿Seguro que quieres eliminar todas las tareas?")) {
    gestor.limpiarTodas();
    renderizarTareas();
    mostrarNotificacion("Todas las tareas han sido eliminadas.", "info");
  }
});

// FUNCIONES DE RENDER Y UTILIDAD

function renderizarTareas() {
  listaTareas.innerHTML = "";

  if (gestor.tareas.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No hay tareas aún. Agrega una desde el formulario.";
    li.style.fontSize = "0.9rem";
    li.style.color = "#666";
    listaTareas.appendChild(li);
    return;
  }

  gestor.tareas.forEach(tarea => {
    const li = document.createElement("li");
    li.className = `task-item ${tarea.estado}`;
    li.dataset.id = tarea.id;

    const main = document.createElement("div");
    main.className = "task-main";

    const desc = document.createElement("div");
    desc.className = "descripcion";
    desc.textContent = tarea.descripcion;
    main.appendChild(desc);

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const fechaCreacion = tarea.fechaCreacion.toLocaleString();
    let metaText = `Creada: ${fechaCreacion} · Estado: ${tarea.estado}`;
    if (tarea.fechaLimite) {
      metaText += " · ";
      const spanCountdown = document.createElement("span");
      spanCountdown.className = "countdown";
      spanCountdown.dataset.id = tarea.id;
      spanCountdown.textContent = obtenerTextoCountdown(tarea);
      meta.append(document.createTextNode(metaText), spanCountdown);
    } else {
      meta.textContent = metaText;
    }

    main.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const btnCompletar = document.createElement("button");
    btnCompletar.textContent = tarea.estado === "pendiente" ? "Completar" : "Reabrir";
    btnCompletar.className = "btn-completar";

    const btnEditar = document.createElement("button");
    btnEditar.textContent = "Editar";
    btnEditar.className = "btn-editar";

    const btnEliminar = document.createElement("button");
    btnEliminar.textContent = "Eliminar";
    btnEliminar.className = "btn-eliminar";

    actions.append(btnCompletar, btnEditar, btnEliminar);

    li.append(main, actions);
    listaTareas.appendChild(li);
  });
}

// Notificación con setTimeout
function mostrarNotificacion(mensaje, tipo = "info") {
  const div = document.createElement("div");
  div.className = `notification ${tipo}`;
  div.textContent = mensaje;
  notificaciones.appendChild(div);

  setTimeout(() => {
    div.remove();
  }, 2000);
}

// Contador regresivo global (setInterval)
function iniciarContadorGlobal() {
  setInterval(() => {
    const spans = document.querySelectorAll(".countdown");
    spans.forEach(span => {
      const id = Number(span.dataset.id);
      const tarea = gestor.obtenerTarea(id);
      if (tarea && tarea.fechaLimite) {
        span.textContent = obtenerTextoCountdown(tarea);
      }
    });
  }, 1000);
}

function obtenerTextoCountdown(tarea) {
  const ahora = new Date();
  const diffMs = tarea.fechaLimite - ahora;
  if (diffMs <= 0) {
    return "¡Vencida!";
  }
  const segundos = Math.floor(diffMs / 1000) % 60;
  const minutos = Math.floor(diffMs / (1000 * 60)) % 60;
  const horas = Math.floor(diffMs / (1000 * 60 * 60)) % 24;
  const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  return `Faltan ${dias}d ${horas}h ${minutos}m ${segundos}s`;
}

// Notificación inicial tras 2 segundos (ejemplo asincronía)
setTimeout(() => {
  mostrarNotificacion("Bienvenida a TaskFlow. Crea tu primera tarea.", "info");
}, 2000);
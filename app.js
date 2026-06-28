/* ============================================================
   CONFIGURACIÓN SUPABASE
============================================================ */
const SUPABASE_URL = "https://lqcxikznuruxpdmcvnmi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable__p3d4XZqKEGyX_wD3m0GYg_wifdQk9F";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ============================================================
   UTILIDADES
============================================================ */
function toNum(v) {
  if (v === null || v === undefined) return 0;
  const s = String(v).replace(/\s+/g, "").replace(/,/g, "");
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function fmt(n) {
  return Number(n || 0).toLocaleString("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getWeekNumber(date = new Date()) {
  const target = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target - yearStart) / 86400000 + 1) / 7);
}

/* ============================================================
   REFERENCIAS DOM
============================================================ */
const tablaPagosBody = document.querySelector("#tablaPagos tbody");
const tablaTransBody = document.querySelector("#tablaTransporte tbody");
const tablaGastosBody = document.querySelector("#tablaGastos tbody");
const tablaPrestBody = document.querySelector("#tablaPrestamos tbody");

const addPagoBtn = document.getElementById("addPago");
const addTransBtn = document.getElementById("addTrans");
const addGastoBtn = document.getElementById("addGasto");
const addPrestBtn = document.getElementById("addPrest");

const totalPagosEl = document.getElementById("total_pagos");
const totalTransEl = document.getElementById("total_trans");
const totalGastosEl = document.getElementById("total_gastos");
const totalPrestEl = document.getElementById("total_prest");
const totalDeduEl = document.getElementById("total_deducciones");
const totalAPagarEl = document.getElementById("total_a_pagar");
const inputRet = document.getElementById("input_retencion");

const statusEl = document.getElementById("status");

const semanaInput = document.getElementById("semana");
const fechaLiqDisplay = document.getElementById("fecha_liq_display");
const semanaDisplay = document.getElementById("semana_display");
const productorHeader = document.getElementById("producer_name_header");

/* ============================================================
   HELPERS PARA CAMPOS
============================================================ */
function mk(type, props = {}) {
  const i = document.createElement("input");
  i.type = type;
  Object.assign(i, props);
  i.style.width = "100%";
  return i;
}

function tdWrap(el) {
  const td = document.createElement("td");
  td.appendChild(el);
  return td;
}

/* ============================================================
   FILAS DINÁMICAS
============================================================ */
function addPagoRow(data = {}) {
  const tr = document.createElement("tr");

  const fecha = mk("date", { value: data.fecha || "" });
  const tipo = mk("text", { value: data.tipo_fruta || "" });
  const cajas = mk("number", { value: data.cajas || 0 });
  const valor = mk("number", { value: data.valor_caja || 0, step: "any" });
  const trm = mk("number", { value: data.trm || 0 });
  const rechaz = mk("number", { value: data.rechazadas || 0 });

  const subtotal = mk("number", {
    value: data.subtotal || 0,
    readOnly: true,
  });
  subtotal.style.background = "#f8f9fb";

  const del = document.createElement("button");
  del.textContent = "Eliminar";
  del.className = "btn";
  del.onclick = () => {
    tr.remove();
    calcularTotales();
  };

  const recalc = () => {
    const c = toNum(cajas.value);
    const r = toNum(rechaz.value);
    const v = toNum(valor.value);

    const cajasValidas = Math.max(c - r, 0);
    subtotal.value = (cajasValidas * v).toFixed(2);

    calcularTotales();
  };

  cajas.oninput = valor.oninput = rechaz.oninput = recalc;

  tr.append(
    tdWrap(fecha),
    tdWrap(tipo),
    tdWrap(cajas),
    tdWrap(valor),
    tdWrap(trm),
    tdWrap(rechaz),
    tdWrap(subtotal),
    tdWrap(del),
  );

  tablaPagosBody.appendChild(tr);
  recalc();
}

function addTransRow(data = {}) {
  const tr = document.createElement("tr");

  const sector = mk("text", { value: data.sector || "" });
  const valor = mk("number", { value: data.valor_unitario || 0 });
  const cajas = mk("number", { value: data.cajas || 0 });
  const total = mk("number", { value: data.total || 0, readOnly: true });
  total.style.background = "#f8f9fb";

  const recalc = () => {
    total.value = (toNum(valor.value) * toNum(cajas.value)).toFixed(2);
    calcularTotales();
  };

  valor.oninput = cajas.oninput = recalc;

  const del = document.createElement("button");
  del.textContent = "Eliminar";
  del.className = "btn";
  del.onclick = () => {
    tr.remove();
    calcularTotales();
  };

  tr.append(
    tdWrap(sector),
    tdWrap(valor),
    tdWrap(cajas),
    tdWrap(total),
    tdWrap(del),
  );
  tablaTransBody.appendChild(tr);
  recalc();
}

function addGastoRow(data = {}) {
  const tr = document.createElement("tr");

  const tipo = mk("text", { value: data.tipo_gasto || "" });
  const valor = mk("number", { value: data.valor_unitario || 0 });
  const cant = mk("number", { value: data.cantidad || 1 });
  const subtotal = mk("number", { value: data.subtotal || 0, readOnly: true });
  subtotal.style.background = "#f8f9fb";

  const recalc = () => {
    subtotal.value = (toNum(valor.value) * toNum(cant.value)).toFixed(2);
    calcularTotales();
  };

  valor.oninput = cant.oninput = recalc;

  const del = document.createElement("button");
  del.textContent = "Eliminar";
  del.className = "btn";
  del.onclick = () => {
    tr.remove();
    calcularTotales();
  };

  tr.append(
    tdWrap(tipo),
    tdWrap(valor),
    tdWrap(cant),
    tdWrap(subtotal),
    tdWrap(del),
  );
  tablaGastosBody.appendChild(tr);
  recalc();
}

function addPrestRow(data = {}) {
  const tr = document.createElement("tr");

  const fecha = mk("date", { value: data.fecha || "" });
  const valor = mk("number", { value: data.valor_prestado || 0 });
  const descuento = mk("number", { value: data.descuento || 0 });
  const abono = mk("number", { value: data.abono || 0 });

  const totalAb = mk("number", {
    value: (toNum(descuento.value) + toNum(abono.value)).toFixed(2),
    readOnly: true,
  });
  totalAb.style.background = "#f8f9fb";

  const pendiente = mk("number", {
    value: (
      toNum(valor.value) -
      (toNum(descuento.value) + toNum(abono.value))
    ).toFixed(2),
    readOnly: true,
  });
  pendiente.style.background = "#f8f9fb";

  const recalc = () => {
    totalAb.value = (toNum(descuento.value) + toNum(abono.value)).toFixed(2);
    pendiente.value = (toNum(valor.value) - toNum(totalAb.value)).toFixed(2);
    calcularTotales();
  };

  valor.oninput = descuento.oninput = abono.oninput = recalc;

  const del = document.createElement("button");
  del.textContent = "Eliminar";
  del.className = "btn";
  del.onclick = () => {
    tr.remove();
    calcularTotales();
  };

  tr.append(
    tdWrap(fecha),
    tdWrap(valor),
    tdWrap(descuento),
    tdWrap(abono),
    tdWrap(totalAb),
    tdWrap(pendiente),
    tdWrap(del),
  );

  tablaPrestBody.appendChild(tr);
  recalc();
}

/* ============================================================
   INICIALIZACIÓN DE FILAS
============================================================ */
addPagoRow();
addTransRow();
addGastoRow();
addPrestRow();

addPagoBtn.onclick = () => addPagoRow();
addTransBtn.onclick = () => addTransRow();
addGastoBtn.onclick = () => addGastoRow();
addPrestBtn.onclick = () => addPrestRow();

/* ============================================================
   CÁLCULO DE TOTALES
============================================================ */
function calcularTotales() {
  let totalPagos = 0;
  let totalTrans = 0;
  let totalGastos = 0;
  let totalPrest = 0;

  // PAGOS
  tablaPagosBody.querySelectorAll("tr").forEach((tr) => {
    totalPagos += toNum(tr.cells[6].querySelector("input").value);
  });

  // TRANSPORTE
  tablaTransBody.querySelectorAll("tr").forEach((tr) => {
    totalTrans += toNum(tr.cells[3].querySelector("input").value);
  });

  // GASTOS
  tablaGastosBody.querySelectorAll("tr").forEach((tr) => {
    totalGastos += toNum(tr.cells[3].querySelector("input").value);
  });

  // PRÉSTAMOS → total abonado
  tablaPrestBody.querySelectorAll("tr").forEach((tr) => {
    totalPrest += toNum(tr.cells[4].querySelector("input").value);
  });

  const ret = toNum(inputRet.value);
  const totalDedu = totalTrans + totalGastos + totalPrest;
  const totalAPagar = totalPagos - totalDedu - ret;

  totalPagosEl.textContent = fmt(totalPagos);
  totalTransEl.textContent = fmt(totalTrans);
  totalGastosEl.textContent = fmt(totalGastos);
  totalPrestEl.textContent = fmt(totalPrest);
  totalDeduEl.textContent = fmt(totalDedu);
  totalAPagarEl.textContent = fmt(totalAPagar);

  const now = new Date();
  fechaLiqDisplay.textContent = now.toLocaleString("es-CO");
  semanaDisplay.textContent = semanaInput.value;
}

document.addEventListener("input", (e) => {
  if (e.target.tagName === "INPUT") calcularTotales();
});

/* ============================================================
   SINCRONIZAR HEADER CON NOMBRE
============================================================ */
document.getElementById("productor_nombre").addEventListener("input", (e) => {
  if (productorHeader) {
    productorHeader.textContent = e.target.value || "TEODORO NISPERUZA";
  }
});

/* ============================================================
   BUSCAR PRODUCTOR POR CÓDIGO (AUTOCOMPLETAR)
============================================================ */
document.getElementById("productor_codigo").addEventListener("blur", async (e) => {
  const codigo = e.target.value.trim();
  if (!codigo) return;

  if (statusEl) statusEl.textContent = "Buscando productor...";

  try {
    const { data: productor, error } = await supabaseClient
      .from("productores")
      .select("*")
      .eq("codigo", codigo)
      .maybeSingle();

    if (error) throw error;

    if (productor) {
      document.getElementById("productor_nombre").value = productor.nombre || "";
      document.getElementById("productor_banco").value = productor.banco || "";
      document.getElementById("productor_tipo_cuenta").value = productor.tipo_cuenta || "";
      document.getElementById("productor_num_cuenta").value = productor.numero_cuenta || "";
      document.getElementById("productor_documento").value = productor.documento || "";
      document.getElementById("productor_titular").value = productor.titular || "";

      if (productorHeader) {
        productorHeader.textContent = productor.nombre || "TEODORO NISPERUZA";
      }

      if (statusEl) {
        statusEl.textContent = "¡Productor encontrado e importado!";
        setTimeout(() => (statusEl.textContent = ""), 2500);
      }
    } else {
      if (statusEl) {
        statusEl.textContent = "Código disponible (Nuevo productor).";
        setTimeout(() => (statusEl.textContent = ""), 3000);
      }
    }
  } catch (err) {
    console.error("Error al buscar productor:", err);
    if (statusEl) statusEl.textContent = "Error al verificar código.";
  }
});

/* ============================================================
   FUNCIONES PDF (CORREGIDO: NOMBRE, LOGO LOCAL Y COLORES)
============================================================ */
function generarTablaPDF(selectorTabla) {
  const tablaOriginal = document.querySelector(selectorTabla);
  if (!tablaOriginal) return "";

  let html = `<table class="print-table" style="width:100%; border-collapse: collapse; margin-bottom: 15px; font-size: 12px; font-family: sans-serif;">`;
  html += "<thead><tr>";

  const ths = tablaOriginal.querySelectorAll("thead th");
  ths.forEach((th, index) => {
    if (index < ths.length - 1) {
      html += `<th style="border: 1px solid #ccc; padding: 5px; background: #eee;">${th.textContent}</th>`;
    }
  });
  html += "</tr></thead><tbody>";

  const trs = tablaOriginal.querySelectorAll("tbody tr");
  trs.forEach((tr) => {
    html += '<tr class="no-break">';
    const tds = tr.querySelectorAll("td");
    tds.forEach((td, index) => {
      if (index < tds.length - 1) {
        const input = td.querySelector("input");
        const valor = input ? input.value : td.textContent;
        html += `<td style="border: 1px solid #ccc; padding: 5px;">${valor}</td>`;
      }
    });
    html += "</tr>";
  });

  html += "</tbody></table>";
  return html;
}

async function generarPDF() {
  try {
    const productor =
      document.getElementById("productor_nombre").value || "N/A";
    const codigo = document.getElementById("productor_codigo").value || "N/A";
    const banco = document.getElementById("productor_banco").value || "N/A";
    const tipoCuenta =
      document.getElementById("productor_tipo_cuenta").value || "N/A";
    const numCuenta =
      document.getElementById("productor_num_cuenta").value || "N/A";
    const documento =
      document.getElementById("productor_documento").value || "N/A";
    const titular = document.getElementById("productor_titular").value || "N/A";

    const semana = document.getElementById("semana").value;
    const fecha = new Date().toLocaleString("es-CO");
    const logoUrl = "logo.jpeg";

    const pagosHTML = generarTablaPDF("#tablaPagos");
    const transHTML = generarTablaPDF("#tablaTransporte");
    const gastosHTML = generarTablaPDF("#tablaGastos");
    const prestHTML = generarTablaPDF("#tablaPrestamos");

    const totalesHTML = `
      <table class="print-table" style="width:100%; border-collapse: collapse; font-size: 14px; margin-top: 20px; font-family: sans-serif;">
          <tr class="no-break">
            <td style="padding:6px; font-weight:bold;">Total Pagos:</td>
            <td style="padding:6px; text-align:right;">${totalPagosEl.textContent}</td>
          </tr>
          <tr class="no-break">
            <td style="padding:6px;">(-) Total Deducciones:</td>
            <td style="padding:6px; text-align:right;">${totalDeduEl.textContent}</td>
          </tr>
          <tr class="no-break">
            <td style="padding:6px;">(-) Retención:</td>
            <td style="padding:6px; text-align:right;">${fmt(inputRet.value)}</td>
          </tr>
          <tr class="no-break" style="background-color: #f0f0f0;">
            <td style="padding:8px; font-weight:bold; font-size: 16px;">TOTAL A PAGAR:</td>
            <td style="padding:8px; text-align:right; font-weight:bold; font-size: 16px; color: #004A29;">${totalAPagarEl.textContent}</td>
          </tr>
      </table>
    `;

    const printarea = document.getElementById("printarea");

    printarea.innerHTML = `
        <style>
          tr, td, th {
             page-break-inside: avoid !important;
             break-inside: avoid !important;
          }
          .no-break {
             page-break-inside: avoid !important;
             break-inside: avoid !important;
          }
          .print-container {
             padding: 0px; 
             font-family: Arial, sans-serif; 
             color: #333; 
             background: white;
             width: 100%;
          }
        </style>

        <div class="print-container">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 25px; border-bottom: 2px solid #004A29; padding-bottom: 15px;">
               <img src="${logoUrl}" alt="Logo" style="height: 90px; width: auto; margin-right: 20px; object-fit: contain;">
               <div style="text-align: right; flex-grow: 1; padding-top: 10px;">
                  <h2 style="margin:0; color: #004A29; font-size: 24px; line-height: 1.2;">EXPORTACIONES EMATHEW S.A.S</h2>
                  <p style="margin:5px 0; color: #666; font-size: 14px;">SISTEMA DE LIQUIDACIÓN DE EMBARQUES</p>
               </div>
            </div>
            
            <div class="no-break" style="margin-bottom: 25px; background: #f9f9f9; padding: 15px; border-radius: 8px; border: 1px solid #eee;">
              <h3 style="margin-top: 0; color: #004A29; font-size: 16px; border-bottom: 1px solid #e0e0e0; padding-bottom: 8px; margin-bottom: 15px;">Información del Productor</h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px;">
                  <div><strong style="color:#555;">Productor:</strong> <span style="font-size:14px">${productor}</span></div>
                  <div><strong style="color:#555;">Código:</strong> ${codigo}</div>
                  <div><strong style="color:#555;">Banco:</strong> ${banco}</div>
                  <div><strong style="color:#555;">Tipo de Cuenta:</strong> ${tipoCuenta}</div>
                  <div><strong style="color:#555;">No. Cuenta:</strong> ${numCuenta}</div>
                  <div><strong style="color:#555;">CC/NIT Titular:</strong> ${documento}</div>
                  <div style="grid-column: 1 / -1; border-top: 1px dashed #ddd; padding-top: 8px;">
                    <strong style="color:#555;">Nombre Titular Cuenta:</strong> ${titular}
                  </div>
              </div>
              <div style="margin-top: 15px; border-top: 1px solid #ddd; padding-top: 10px; text-align: right; font-size: 12px; color: #777;">
                <strong>Fecha Impresión:</strong> ${fecha} — <strong>Semana:</strong> ${semana}
              </div>
            </div>

            <h3 class="no-break" style="border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-top: 30px;">2. Pagos</h3>
            ${pagosHTML}

            <h3 class="no-break" style="border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-top: 20px;">3. Transporte</h3>
            ${transHTML}

            <h3 class="no-break" style="border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-top: 20px;">4. Gastos</h3>
            ${gastosHTML}

            <h3 class="no-break" style="border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-top: 20px;">5. Préstamos</h3>
            ${prestHTML}

            <div class="no-break" style="margin-top: 20px; border-top: 2px solid #333; padding-top: 10px;">
               ${totalesHTML}
            </div>
        </div>
    `;

    printarea.style.display = "block";
    printarea.style.position = "absolute";
    printarea.style.left = "0";
    printarea.style.top = "0";
    printarea.style.zIndex = "9999";

    await new Promise((resolve) => setTimeout(resolve, 500));

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF("p", "pt", "letter");

    const sideMargin = 20;
    const verticalMargin = 40;
    const margins = [verticalMargin, sideMargin, verticalMargin, sideMargin];

    return new Promise((resolve) => {
      pdf.html(printarea, {
        x: sideMargin,
        y: verticalMargin,
        html2canvas: {
          scale: 0.6,
          useCORS: true,
          logging: false,
        },
        width: pdf.internal.pageSize.getWidth() - sideMargin * 2,
        windowWidth: 1000,
        margin: margins,
        autoPaging: "text",
        callback: function (doc) {
          doc.save(
            `Liquidacion_${productor.replace(/\s+/g, "_").substring(0, 20)}_Semana_${semana}.pdf`,
          );
          printarea.style.display = "none";
          resolve();
        },
      });
    });
  } catch (error) {
    console.error("Error al generar PDF:", error);
    alert("Hubo un error al generar el PDF. Revisa la consola.");
    document.getElementById("printarea").style.display = "none";
  }
}

/* ============================================================
   FUNCIÓN PARA LIMPIAR EL FORMULARIO
============================================================ */
function limpiarFormulario() {
  document.getElementById("productor_nombre").value = "";
  document.getElementById("productor_codigo").value = "";
  document.getElementById("productor_banco").value = "";
  document.getElementById("productor_tipo_cuenta").value = "";
  document.getElementById("productor_num_cuenta").value = "";
  document.getElementById("productor_documento").value = "";
  document.getElementById("productor_titular").value = "";

  if (productorHeader) {
    productorHeader.textContent = "TEODORO NISPERUZA";
  }

  tablaPagosBody.innerHTML = "";
  tablaTransBody.innerHTML = "";
  tablaGastosBody.innerHTML = "";
  tablaPrestBody.innerHTML = "";

  addPagoRow();
  addTransRow();
  addGastoRow();
  addPrestRow();

  inputRet.value = 0;

  const now = new Date();
  semanaInput.value = getWeekNumber(now);
  calcularTotales();
}

/* ============================================================
   BOTÓN ÚNICO: GUARDAR EN SUPABASE, GENERAR PDF Y LIMPIAR
============================================================ */
document
  .getElementById("procesarLiquidacion")
  .addEventListener("click", async () => {
    const btnProcesar = document.getElementById("procesarLiquidacion");
    const textoOriginal = btnProcesar.textContent;

    const nombre = document.getElementById("productor_nombre").value.trim();
    const codigo = document.getElementById("productor_codigo").value.trim();

    if (!nombre || !codigo) {
      alert("Por favor, completa el Código y el Nombre del productor antes de procesar.");
      return;
    }

    btnProcesar.textContent = "Procesando todo...";
    btnProcesar.disabled = true;
    statusEl.textContent = "Guardando en base de datos...";

    try {
      /* --------- PASO 1: VERIFICAR SI EL PRODUCTOR YA EXISTE --------- */
      const { data: existente, error: errCheck } = await supabaseClient
        .from("productores")
        .select("id")
        .eq("codigo", codigo)
        .maybeSingle();

      if (errCheck) throw errCheck;

      let productorId;

      const productorPayload = {
        nombre,
        codigo,
        banco: document.getElementById("productor_banco").value.trim(),
        tipo_cuenta: document.getElementById("productor_tipo_cuenta").value.trim(),
        numero_cuenta: document.getElementById("productor_num_cuenta").value.trim(),
        documento: document.getElementById("productor_documento").value.trim(),
        titular: document.getElementById("productor_titular").value.trim(),
      };

      if (existente) {
        // SI EXISTE: Actualizamos sus datos (Evita el error de clave duplicada)
        productorId = existente.id;
        const { error: errUpdate } = await supabaseClient
          .from("productores")
          .update(productorPayload)
          .eq("id", productorId);

        if (errUpdate) throw errUpdate;
      } else {
        // SI NO EXISTE: Hacemos el Insert regular
        const { data: prodInsert, error: errProd } = await supabaseClient
          .from("productores")
          .insert(productorPayload)
          .select()
          .maybeSingle();

        if (errProd) throw errProd;
        productorId = prodInsert.id;
      }

      calcularTotales();
      const now = new Date();

      /* --------- PASO 2: GUARDAR LIQUIDACIÓN --------- */
      const liquidPayload = {
        productor_id: productorId,
        total_pagos: toNum(totalPagosEl.textContent),
        total_deducciones: toNum(totalDeduEl.textContent),
        total_retencion: toNum(inputRet.value),
        total_a_pagar: toNum(totalAPagarEl.textContent),
        fecha_liquidacion: now.toISOString(),
        semana: parseInt(semanaInput.value),
      };

      const { data: liqInsert, error: errL } = await supabaseClient
        .from("liquidaciones")
        .insert(liquidPayload)
        .select()
        .maybeSingle();

      if (errL) throw errL;
      const liqId = liqInsert.id;

      const pagosPayload = [];
      const transPayload = [];
      const gastosPayload = [];
      const prestPayload = [];

      tablaPagosBody.querySelectorAll("tr").forEach((tr) => {
        const fecha =
          tr.cells[0].querySelector("input").value ||
          new Date().toISOString().slice(0, 10);
        const tipo = tr.cells[1].querySelector("input").value;
        const cajas = toNum(tr.cells[2].querySelector("input").value);
        const valor = toNum(tr.cells[3].querySelector("input").value);
        const trm = toNum(tr.cells[4].querySelector("input").value);
        const rechaz = toNum(tr.cells[5].querySelector("input").value);
        const sub = toNum(tr.cells[6].querySelector("input").value);

        if (tipo || cajas || valor || sub) {
          pagosPayload.push({
            liquidacion_id: liqId,
            fecha,
            tipo_fruta: tipo,
            cajas,
            valor_caja: valor,
            trm,
            rechazadas: rechaz,
            subtotal: sub,
          });
        }
      });
      if (pagosPayload.length)
        await supabaseClient.from("pagos").insert(pagosPayload);

      tablaTransBody.querySelectorAll("tr").forEach((tr) => {
        const sector = tr.cells[0].querySelector("input").value;
        const valor = toNum(tr.cells[1].querySelector("input").value);
        const cajas = toNum(tr.cells[2].querySelector("input").value);
        const total = toNum(tr.cells[3].querySelector("input").value);

        if (sector || valor || cajas || total)
          transPayload.push({
            liquidacion_id: liqId,
            sector,
            valor_unitario: valor,
            cajas,
            total,
          });
      });
      if (transPayload.length)
        await supabaseClient.from("transporte").insert(transPayload);

      tablaGastosBody.querySelectorAll("tr").forEach((tr) => {
        const tipo = tr.cells[0].querySelector("input").value;
        const valor = toNum(tr.cells[1].querySelector("input").value);
        const cant = toNum(tr.cells[2].querySelector("input").value);
        const sub = toNum(tr.cells[3].querySelector("input").value);

        if (tipo || valor || cant || sub)
          gastosPayload.push({
            liquidacion_id: liqId,
            tipo_gasto: tipo,
            valor_unitario: valor,
            cantidad: cant,
            subtotal: sub,
          });
      });
      if (gastosPayload.length)
        await supabaseClient.from("gastos").insert(gastosPayload);

      tablaPrestBody.querySelectorAll("tr").forEach((tr) => {
        const fecha =
          tr.cells[0].querySelector("input").value ||
          new Date().toISOString().slice(0, 10);
        const v = toNum(tr.cells[1].querySelector("input").value);
        const d = toNum(tr.cells[2].querySelector("input").value);
        const a = toNum(tr.cells[3].querySelector("input").value);
        const totalAb = toNum(tr.cells[4].querySelector("input").value);
        const pend = toNum(tr.cells[5].querySelector("input").value);

        if (v || d || a)
          prestPayload.push({
            liquidacion_id: liqId,
            fecha,
            valor_prestado: v,
            descuento: d,
            abono: a,
            total_abonado: totalAb,
            pendiente: pend,
          });
      });
      if (prestPayload.length)
        await supabaseClient.from("prestamos").insert(prestPayload);

      statusEl.textContent = "¡Guardado con éxito! Generando PDF...";

      /* --------- PASO 3: GENERAR EL PDF --------- */
      await generarPDF();

      /* --------- PASO 4: LIMPIAR TODO --------- */
      statusEl.textContent = "Limpiando formulario...";
      limpiarFormulario();

      statusEl.textContent = "¡Todo procesado correctamente ✔!";
      setTimeout(() => (statusEl.textContent = ""), 3000);
    } catch (err) {
      console.error(err);
      alert("Hubo un error en el proceso: " + err.message);
      statusEl.textContent = "Error en el proceso.";
    } finally {
      btnProcesar.textContent = textoOriginal;
      btnProcesar.disabled = false;
    }
  });

/* ============================================================
   CALCULAR EN LOAD
============================================================ */
window.addEventListener("load", () => {
  const now = new Date();
  semanaInput.value = getWeekNumber(now);
  fechaLiqDisplay.textContent = now.toLocaleString("es-CO");
  semanaDisplay.textContent = semanaInput.value;

  if (productorHeader) {
    productorHeader.textContent =
      document.getElementById("productor_nombre").value || "TEODORO NISPERUZA";
  }

  calcularTotales();
});
// Configuracion de la API y monedas permitidas
const API_URL = "https://mindicador.cl/api";
const availableCurrencies = ["dolar", "euro"];

// Elementos del DOM utilizados por la aplicacion
const form = document.querySelector("#formulario-conversor");
const amountInput = document.querySelector("#monto");
const currencySelect = document.querySelector("#moneda");
const submitButton = document.querySelector("#boton-buscar");
const result = document.querySelector("#resultado");
const errorMessage = document.querySelector("#mensaje-error");
const chartSection = document.querySelector("#seccion-grafico");
const chartCanvas = document.querySelector("#grafico-moneda");

// Referencia al grafico activo para poder reemplazarlo
let currencyChart;

// Consulta datos de la API y controla respuestas incorrectas
async function getData(endpoint = "") {
  const response = await fetch(`${API_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`La consulta falló con el código ${response.status}.`);
  }

  return response.json();
}

// Obtiene los indicadores y carga las monedas en el selector
async function loadCurrencies() {
  try {
    const indicators = await getData();

    currencySelect.innerHTML = '<option value="">Seleccione moneda</option>';

    availableCurrencies.forEach((currencyCode) => {
      const currency = indicators[currencyCode];

      if (!currency) return;

      const option = document.createElement("option");
      option.value = currency.codigo;
      option.textContent = currency.nombre;
      currencySelect.appendChild(option);
    });

    if (currencySelect.options.length <= 1) {
      throw new Error("No se encontraron monedas disponibles.");
    }

    submitButton.disabled = false;
    errorMessage.textContent = "";
  } catch (error) {
    currencySelect.innerHTML = '<option value="">Monedas no disponibles</option>';
    errorMessage.textContent = `Error: ${error.message}`;
  }
}

// Da formato monetario al resultado segun la moneda seleccionada
function formatCurrency(value, currency) {
  const currencyCodes = {
    dolar: "USD",
    euro: "EUR",
  };

  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: currencyCodes[currency],
    maximumFractionDigits: 2,
  }).format(value);
}

// Construye el grafico con los ultimos diez valores disponibles
function renderChart(series, currencyName) {
  const lastTenDays = series.slice(0, 10).reverse();
  const labels = lastTenDays.map((item) =>
    new Intl.DateTimeFormat("es-CL", {
      day: "2-digit",
      month: "2-digit",
    }).format(new Date(item.fecha)),
  );
  const values = lastTenDays.map((item) => item.valor);

  if (currencyChart) {
    currencyChart.destroy();
  }

  currencyChart = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `Valor ${currencyName} últimos 10 días`,
          data: values,
          borderColor: "#ff4560",
          backgroundColor: "rgb(255 69 96 / 14%)",
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.2,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: false,
        },
      },
    },
  });

  chartSection.hidden = false;
}

// Valida el formulario, calcula la conversion y actualiza la interfaz
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const amount = Number(amountInput.value);
  const currencyCode = currencySelect.value;

  if (!Number.isFinite(amount) || amount <= 0 || !currencyCode) {
    errorMessage.textContent = "Ingresa un monto válido y selecciona una moneda.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Consultando...";
  result.textContent = "...";
  errorMessage.textContent = "";

  try {
    const currencyData = await getData(`/${currencyCode}`);
    const currentValue = currencyData.serie[0]?.valor;

    if (!currentValue) {
      throw new Error("La moneda seleccionada no tiene valores disponibles.");
    }

    const conversion = amount / currentValue;
    result.textContent = `Resultado: ${formatCurrency(conversion, currencyCode)}`;
    renderChart(currencyData.serie, currencyData.nombre);
  } catch (error) {
    result.textContent = "...";
    errorMessage.textContent = `Error: ${error.message}`;
    chartSection.hidden = true;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Buscar";
  }
});

// Carga las monedas disponibles al iniciar la pagina
loadCurrencies();
